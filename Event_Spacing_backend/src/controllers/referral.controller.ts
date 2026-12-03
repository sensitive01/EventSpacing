import { Response, NextFunction } from "express";
import crypto from "crypto";
import { User, IUser } from "../models/User";
import { ReferralInvite } from "../models/ReferralInvite";
import { AuthenticatedRequest } from "../middleware/auth.middleware";

export const REFERRER_BONUS_INR = 1000;
export const VENUE_REFERRAL_BONUS_INR = 2000;
export const MARKETPLACE_REFERRAL_BONUS_INR = 1500;
export const REFEREE_BONUS_INR = 500;

export function getRewardForReferralType(type: string): number {
  if (type === "venue") return VENUE_REFERRAL_BONUS_INR;
  if (type === "marketplace") return MARKETPLACE_REFERRAL_BONUS_INR;
  return REFERRER_BONUS_INR;
}

/**
 * Generates or returns the existing unique Event Spacing referral code for a user.
 */
export async function ensureUserReferralCode(user: IUser): Promise<string> {
  if (user.referralCode) {
    return user.referralCode;
  }

  for (let attempt = 0; attempt < 6; attempt++) {
    const prefix = (user.name || "ES")
      .replace(/[^A-Za-z]/g, "")
      .toUpperCase()
      .slice(0, 3)
      .padEnd(2, "X");
    const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
    const candidate = `ES${prefix}${suffix}`;

    const clash = await User.exists({ referralCode: candidate });
    if (!clash) {
      user.referralCode = candidate;
      await user.save();
      return candidate;
    }
  }

  const fallback = `ES${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  user.referralCode = fallback;
  await user.save();
  return fallback;
}

/**
 * Shared helper to apply a referral code between a newly referred user and referrer.
 */
export async function applyReferralBetweenUsers(
  referee: IUser,
  rawCode: string
): Promise<{ applied: boolean; message: string; referrerName?: string }> {
  const normalizedCode = rawCode.trim().toUpperCase();
  if (!normalizedCode) {
    return { applied: false, message: "Please enter a valid referral code." };
  }

  if (referee.referredBy) {
    return { applied: false, message: "A referral code has already been applied to your account." };
  }

  const referrer = await User.findOne({ referralCode: normalizedCode });
  if (!referrer) {
    return { applied: false, message: "Referral code not found. Please verify and try again." };
  }

  if (referrer._id.toString() === referee._id.toString()) {
    return { applied: false, message: "You cannot apply your own referral code." };
  }

  // Check if there is a pending ReferralInvite matching this referee's phone or email
  const inviteQuery: any[] = [];
  if (referee.phone) {
    const tail = referee.phone.replace(/\D/g, "").slice(-10);
    if (tail.length >= 6) inviteQuery.push({ nomineePhone: new RegExp(`${tail}$`) });
  }
  if (referee.email) {
    inviteQuery.push({ nomineeEmail: referee.email.toLowerCase().trim() });
  }

  let matchedInvite: any = null;
  if (inviteQuery.length > 0) {
    matchedInvite = await ReferralInvite.findOne({
      referrerId: referrer._id,
      status: "pending",
      $or: inviteQuery,
    });
  }

  const referralType = matchedInvite?.referralType || (referee.role === "vendor" ? "venue" : "user");
  const bonusAmount = getRewardForReferralType(referralType);
  const category =
    referralType === "venue"
      ? "venue_referral"
      : referralType === "marketplace"
      ? "marketplace_referral"
      : "user_referral";

  const label =
    referralType === "venue"
      ? `Venue Partner Referral Bonus (${referee.name})`
      : referralType === "marketplace"
      ? `Marketplace Partner Referral Bonus (${referee.name})`
      : `User Referral Bonus (${referee.name})`;

  referrer.referralCredits = (referrer.referralCredits || 0) + bonusAmount;
  referrer.walletTransactions = [
    {
      id: `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      type: "credit",
      amount: bonusAmount,
      description: label,
      category,
      createdAt: new Date(),
    },
    ...(referrer.walletTransactions || []),
  ];
  await referrer.save();

  referee.referredBy = referrer._id;
  referee.referralCredits = (referee.referralCredits || 0) + REFEREE_BONUS_INR;
  referee.walletTransactions = [
    {
      id: `TXN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
      type: "credit",
      amount: REFEREE_BONUS_INR,
      description: `Welcome Referral Bonus (Invited by ${referrer.name})`,
      category: "welcome_bonus",
      createdAt: new Date(),
    },
    ...(referee.walletTransactions || []),
  ];
  await referee.save();

  if (matchedInvite) {
    matchedInvite.status = "joined";
    matchedInvite.joinedUserId = referee._id;
    await matchedInvite.save();
  }

  return {
    applied: true,
    message: `Applied code ${normalizedCode}! You earned ₹${REFEREE_BONUS_INR} wallet bonus.`,
    referrerName: referrer.name,
  };
}

/**
 * GET /api/referrals/me
 * Returns logged-in user's referral code, wallet credits, wallet ledger, invites, and referred accounts.
 */
export const getMyReferrals = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const referralCode = await ensureUserReferralCode(req.user);

    const [referredUsers, referredByUser, referralInvites] = await Promise.all([
      User.find({ referredBy: req.user._id })
        .select("name role businessName createdAt")
        .sort({ createdAt: -1 })
        .limit(50),
      req.user.referredBy
        ? User.findById(req.user.referredBy).select("name referralCode")
        : Promise.resolve(null),
      ReferralInvite.find({ referrerId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    const rawTxns = Array.isArray(req.user.walletTransactions)
      ? req.user.walletTransactions
      : [];

    // Backfill display entries if user earned credits prior to walletTransactions array
    const walletTransactions =
      rawTxns.length > 0
        ? [...rawTxns].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          )
        : [
            ...(req.user.referredBy
              ? [
                  {
                    id: "TXN-WELCOME",
                    type: "credit" as const,
                    amount: REFEREE_BONUS_INR,
                    description: `Welcome Bonus (Referred by ${referredByUser?.name || "Partner"})`,
                    category: "welcome_bonus" as const,
                    createdAt: req.user.createdAt,
                  },
                ]
              : []),
            ...referredUsers.map((u) => ({
              id: `TXN-${u._id.toString().slice(-6).toUpperCase()}`,
              type: "credit" as const,
              amount: u.role === "vendor" ? VENUE_REFERRAL_BONUS_INR : REFERRER_BONUS_INR,
              description: `${u.role === "vendor" ? "Partner" : "User"} Referral Bonus (${u.name})`,
              category: (u.role === "vendor" ? "venue_referral" : "user_referral") as any,
              createdAt: u.createdAt,
            })),
          ];

    const totalEarned = walletTransactions
      .filter((t) => t.type === "credit")
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    const totalRedeemed = walletTransactions
      .filter((t) => t.type === "debit")
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        referralCode,
        referralCredits: req.user.referralCredits || 0,
        walletBalance: req.user.referralCredits || 0,
        totalEarned: Math.max(totalEarned, req.user.referralCredits || 0),
        totalRedeemed,
        referrerBonus: REFERRER_BONUS_INR,
        venueReferralBonus: VENUE_REFERRAL_BONUS_INR,
        marketplaceReferralBonus: MARKETPLACE_REFERRAL_BONUS_INR,
        refereeBonus: REFEREE_BONUS_INR,
        totalReferred: referredUsers.length,
        totalInvites: referralInvites.length,
        hasAppliedReferral: Boolean(req.user.referredBy),
        referredBy: referredByUser
          ? {
              name: referredByUser.name,
              referralCode: referredByUser.referralCode,
            }
          : null,
        walletTransactions,
        referralInvites: referralInvites.map((inv) => ({
          id: inv._id.toString(),
          referralType: inv.referralType,
          nomineeName: inv.nomineeName,
          nomineePhone: inv.nomineePhone || "",
          nomineeEmail: inv.nomineeEmail || "",
          businessOrVenueName: inv.businessOrVenueName || "",
          category: inv.category || "",
          rewardAmount: inv.rewardAmount,
          status: inv.status,
          createdAt: inv.createdAt,
        })),
        referredUsers: referredUsers.map((u) => ({
          id: u._id.toString(),
          name: u.name,
          role: u.role,
          businessName: u.businessName || "",
          rewardEarned: u.role === "vendor" ? VENUE_REFERRAL_BONUS_INR : REFERRER_BONUS_INR,
          joinedAt: u.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/referrals/apply
 * Applies a friend's / partner's referral code to the current authenticated account.
 */
export const applyReferralCode = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const code = typeof req.body?.referralCode === "string" ? req.body.referralCode : "";
    const result = await applyReferralBetweenUsers(req.user, code);

    if (!result.applied) {
      res.status(400).json({ success: false, message: result.message });
      return;
    }

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        referralCredits: req.user.referralCredits,
        referrerName: result.referrerName,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/referrals/invite
 * Submits a User, Venue, or Marketplace Vendor referral invitation.
 */
export const createReferralInvite = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const {
      referralType = "user",
      nomineeName,
      nomineePhone,
      nomineeEmail,
      businessOrVenueName,
      category,
    } = req.body;

    if (!["user", "venue", "marketplace"].includes(referralType)) {
      res.status(400).json({
        success: false,
        message: "referralType must be 'user', 'venue', or 'marketplace'.",
      });
      return;
    }

    if (!nomineeName || !String(nomineeName).trim()) {
      res.status(400).json({
        success: false,
        message: "Nominee / contact name is required.",
      });
      return;
    }

    if (!nomineePhone && !nomineeEmail) {
      res.status(400).json({
        success: false,
        message: "Please provide either a phone number or email address.",
      });
      return;
    }

    const referralCode = await ensureUserReferralCode(req.user);
    const rewardAmount = getRewardForReferralType(referralType);

    const invite = await ReferralInvite.create({
      referrerId: req.user._id,
      referralCode,
      referralType,
      nomineeName: String(nomineeName).trim(),
      nomineePhone: nomineePhone ? String(nomineePhone).trim() : "",
      nomineeEmail: nomineeEmail ? String(nomineeEmail).trim().toLowerCase() : "",
      businessOrVenueName: businessOrVenueName ? String(businessOrVenueName).trim() : "",
      category: category ? String(category).trim() : "",
      rewardAmount,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: `Referral invite sent for ${invite.nomineeName}! You will earn ₹${rewardAmount.toLocaleString("en-IN")} when they join with code ${referralCode}.`,
      data: {
        id: invite._id.toString(),
        referralType: invite.referralType,
        nomineeName: invite.nomineeName,
        nomineePhone: invite.nomineePhone,
        nomineeEmail: invite.nomineeEmail,
        businessOrVenueName: invite.businessOrVenueName,
        category: invite.category,
        rewardAmount: invite.rewardAmount,
        status: invite.status,
        createdAt: invite.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
