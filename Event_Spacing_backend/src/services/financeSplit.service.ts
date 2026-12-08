import mongoose from "mongoose";

export interface SplitParticipantInput {
  memberId: string;
  shareAmount?: number;
  sharePercent?: number;
  shares?: number;
}

export interface ComputedSplit {
  memberId: mongoose.Types.ObjectId;
  shareAmount: number;
  sharePercent?: number;
  shares?: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function computeExpenseSplits(
  totalAmount: number,
  splitType: "equal" | "exact" | "percentage" | "shares",
  participants: SplitParticipantInput[]
): ComputedSplit[] {
  const cleanAmount = Math.max(0, round2(Number(totalAmount) || 0));
  if (!Array.isArray(participants) || participants.length === 0 || cleanAmount === 0) {
    return [];
  }

  if (splitType === "exact") {
    return participants.map((p) => ({
      memberId: new mongoose.Types.ObjectId(p.memberId),
      shareAmount: Math.max(0, round2(Number(p.shareAmount) || 0)),
    }));
  }

  if (splitType === "percentage") {
    let allocated = 0;
    return participants.map((p, idx) => {
      const pct = Math.max(0, Number(p.sharePercent) || 0);
      const amt =
        idx === participants.length - 1
          ? round2(Math.max(0, cleanAmount - allocated))
          : round2((cleanAmount * pct) / 100);
      allocated = round2(allocated + amt);
      return {
        memberId: new mongoose.Types.ObjectId(p.memberId),
        shareAmount: amt,
        sharePercent: pct,
      };
    });
  }

  if (splitType === "shares") {
    const totalShares = participants.reduce(
      (sum, p) => sum + Math.max(0, Number(p.shares) || 1),
      0
    );
    if (totalShares <= 0) return [];
    let allocated = 0;
    return participants.map((p, idx) => {
      const w = Math.max(0, Number(p.shares) || 1);
      const amt =
        idx === participants.length - 1
          ? round2(Math.max(0, cleanAmount - allocated))
          : round2((cleanAmount * w) / totalShares);
      allocated = round2(allocated + amt);
      return {
        memberId: new mongoose.Types.ObjectId(p.memberId),
        shareAmount: amt,
        shares: w,
      };
    });
  }

  // Equal split (remainder assigned to first participant in paise)
  const totalPaise = Math.round(cleanAmount * 100);
  const count = participants.length;
  const basePaise = Math.floor(totalPaise / count);
  const remainder = totalPaise - basePaise * count;

  return participants.map((p, idx) => ({
    memberId: new mongoose.Types.ObjectId(p.memberId),
    shareAmount: (basePaise + (idx === 0 ? remainder : 0)) / 100,
  }));
}

export interface MemberBalanceResult {
  memberId: string;
  name: string;
  totalPaid: number;
  totalShare: number;
  settlementsPaid: number;
  settlementsReceived: number;
  netBalance: number;
}

export interface SimplifiedDebt {
  fromMemberId: string;
  fromName: string;
  toMemberId: string;
  toName: string;
  amount: number;
}

export function calculateGroupBalances(
  members: Array<{ _id: any; name: string }>,
  expenses: Array<{
    isShared: boolean;
    status: string;
    actualAmount: number;
    paidByMemberId?: any;
    splits: Array<{ memberId: any; shareAmount: number }>;
  }>,
  settlements: Array<{
    fromMemberId: any;
    toMemberId: any;
    amount: number;
  }>
): { memberBalances: MemberBalanceResult[]; simplifiedDebts: SimplifiedDebt[] } {
  const map = new Map<string, MemberBalanceResult>();
  for (const m of members) {
    const id = m._id.toString();
    map.set(id, {
      memberId: id,
      name: m.name,
      totalPaid: 0,
      totalShare: 0,
      settlementsPaid: 0,
      settlementsReceived: 0,
      netBalance: 0,
    });
  }

  // Only completed shared expenses contribute to active Google Pay Split balances
  for (const exp of expenses) {
    if (!exp.isShared || exp.status !== "completed" || !exp.actualAmount) continue;
    const payerId = exp.paidByMemberId ? exp.paidByMemberId.toString() : "";
    if (payerId && map.has(payerId)) {
      map.get(payerId)!.totalPaid = round2(map.get(payerId)!.totalPaid + exp.actualAmount);
    }
    for (const s of exp.splits || []) {
      const mid = s.memberId.toString();
      if (map.has(mid)) {
        map.get(mid)!.totalShare = round2(map.get(mid)!.totalShare + (s.shareAmount || 0));
      }
    }
  }

  for (const st of settlements) {
    const fromId = st.fromMemberId.toString();
    const toId = st.toMemberId.toString();
    if (map.has(fromId)) {
      map.get(fromId)!.settlementsPaid = round2(map.get(fromId)!.settlementsPaid + st.amount);
    }
    if (map.has(toId)) {
      map.get(toId)!.settlementsReceived = round2(
        map.get(toId)!.settlementsReceived + st.amount
      );
    }
  }

  const memberBalances = Array.from(map.values()).map((b) => ({
    ...b,
    netBalance: round2(b.totalPaid - b.totalShare + b.settlementsPaid - b.settlementsReceived),
  }));

  // Greedy min-cash-flow debt simplification ("who owes whom")
  const debtors = memberBalances
    .filter((b) => b.netBalance < -0.01)
    .map((b) => ({ id: b.memberId, name: b.name, amt: round2(-b.netBalance) }))
    .sort((a, b) => b.amt - a.amt);

  const creditors = memberBalances
    .filter((b) => b.netBalance > 0.01)
    .map((b) => ({ id: b.memberId, name: b.name, amt: round2(b.netBalance) }))
    .sort((a, b) => b.amt - a.amt);

  const simplifiedDebts: SimplifiedDebt[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const transfer = round2(Math.min(debtors[i].amt, creditors[j].amt));
    if (transfer > 0.01) {
      simplifiedDebts.push({
        fromMemberId: debtors[i].id,
        fromName: debtors[i].name,
        toMemberId: creditors[j].id,
        toName: creditors[j].name,
        amount: transfer,
      });
    }
    debtors[i].amt = round2(debtors[i].amt - transfer);
    creditors[j].amt = round2(creditors[j].amt - transfer);
    if (debtors[i].amt <= 0.01) i++;
    if (creditors[j].amt <= 0.01) j++;
  }

  return { memberBalances, simplifiedDebts };
}
