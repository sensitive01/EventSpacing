import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { User } from "../models/User";
import { AuthenticatedRequest, formatAccountBlockedMessage } from "../middleware/auth.middleware";
import { applyReferralBetweenUsers, ensureUserReferralCode } from "./referral.controller";

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, phone, password, role, companyName, businessName, referralCode } = req.body;

    // Check if user exists with this email or phone
    if (email) {
      const existingEmail = await User.findOne({ email: email.toLowerCase() });
      if (existingEmail) {
        res.status(409).json({
          success: false,
          message: "An account with this email address already exists.",
        });
        return;
      }
    }

    if (phone) {
      const existingPhone = await User.findOne({ phone });
      if (existingPhone) {
        res.status(409).json({
          success: false,
          message: "An account with this phone number already exists.",
        });
        return;
      }
    }

    const assignedRole = role === "organizer" ? "customer" : (role || "customer");
    const user = await User.create({
      name,
      email: email ? email.toLowerCase() : undefined,
      phone,
      password,
      role: assignedRole,
      companyName: companyName || businessName,
      businessName: businessName || companyName,
      kycStatus: assignedRole === "vendor" ? "pending" : "verified",
    });

    const userReferralCode = await ensureUserReferralCode(user);
    if (referralCode && typeof referralCode === "string" && referralCode.trim()) {
      await applyReferralBetweenUsers(user, referralCode);
    }

    const token = user.generateAuthToken();

    res.status(201).json({
      success: true,
      message: "Account registered successfully",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          kycStatus: user.kycStatus || (user.role === "vendor" ? "pending" : "verified"),
          companyName: user.companyName,
          businessName: user.businessName || user.companyName,
          referralCode: userReferralCode,
          referralCredits: user.referralCredits || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, phone, password } = req.body;

    if (!email && !phone) {
      res.status(400).json({
        success: false,
        message: "Please provide either an email or phone number to log in.",
      });
      return;
    }

    const query: any = {};
    if (email) {
      query.email = email.toLowerCase().trim();
    } else if (phone) {
      const cleanDigits = String(phone).replace(/\D/g, "");
      if (cleanDigits.length >= 10) {
        query.phone = new RegExp(`${cleanDigits.slice(-10)}$`);
      } else {
        query.phone = phone;
      }
    }

    const user = await User.findOne(query).select("+password");

    if (!user || !user.password) {
      res.status(401).json({
        success: false,
        message: "Invalid credentials. Please verify your details.",
      });
      return;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      res.status(401).json({
        success: false,
        message: "Invalid credentials. Please verify your details.",
      });
      return;
    }

    if (user.isBlocked) {
      res.status(403).json({
        success: false,
        message: formatAccountBlockedMessage(user.blockedReason),
      });
      return;
    }

    // Role-based portal access control: Prevent customer accounts from logging into Vendor Hub
    if (req.body.role === "vendor") {
      if (user.role === "customer" || user.role === "organizer") {
        res.status(403).json({
          success: false,
          message: "Access Denied: This account is registered as a Customer. Please sign in via the Customer Portal, or register a new Vendor Partner listing.",
        });
        return;
      }
    }

    const referralCode = await ensureUserReferralCode(user);
    const token = user.generateAuthToken();

    res.status(200).json({
      success: true,
      message: "Logged in successfully",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          kycStatus: user.kycStatus || (user.role === "vendor" ? "pending" : "verified"),
          companyName: user.companyName,
          businessName: user.businessName || user.companyName,
          referralCode,
          referralCredits: user.referralCredits || 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendOtp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { phone, role } = req.body;

    // Generate random 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    let user = await User.findOne({ phone });
    if (user?.isBlocked) {
      res.status(403).json({
        success: false,
        message: formatAccountBlockedMessage(user.blockedReason),
      });
      return;
    }

    if (!user) {
      // Pre-create user shell if new
      const assignedRole = role === "organizer" ? "customer" : (role || "customer");
      user = new User({
        name: `Guest (${phone.slice(-4)})`,
        phone,
        role: assignedRole,
        kycStatus: assignedRole === "vendor" ? "pending" : "verified",
      });
    }

    user.otpCode = otp;
    user.otpExpiresAt = otpExpiresAt;
    await user.save();

    console.log(`[OTP Gateway Mock] Sent OTP ${otp} to phone ${phone}`);

    const allowDevOtp =
      process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_OTP === "true";

    res.status(200).json({
      success: true,
      message: `OTP sent successfully to ${phone}`,
      data: {
        // Returned in development mode or when ALLOW_DEV_OTP=true
        devOtp: allowDevOtp ? otp : undefined,
        expiresInSeconds: 300,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { phone, otp, name, role, businessName } = req.body;

    let user = await User.findOne({ phone }).select("+otpCode +otpExpiresAt");
    if (user?.isBlocked) {
      res.status(403).json({
        success: false,
        message: formatAccountBlockedMessage(user.blockedReason),
      });
      return;
    }

    // Allow master dev bypass codes (123456 or vendor demo 481920) in non-production or when ALLOW_DEV_OTP=true
    const allowDevOtp =
      process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_OTP === "true";
    if ((otp === "123456" || otp === "481920") && allowDevOtp) {
      if (!user) {
        const assignedRole = role === "organizer" ? "customer" : (role || "customer");
        user = new User({
          name: name || (assignedRole === "vendor" ? "Vikramaditya Rao" : `Guest (${phone.slice(-4)})`),
          phone,
          role: assignedRole,
          businessName: businessName || (assignedRole === "vendor" ? "Prestige Hospitality & Banquets" : undefined),
          isPhoneVerified: true,
          kycStatus: assignedRole === "vendor" ? "pending" : "verified",
        });
      }
    } else {
      if (!user || !user.otpCode || !user.otpExpiresAt) {
        res.status(400).json({
          success: false,
          message: "No pending OTP verification found for this phone number. Please request an OTP code first.",
        });
        return;
      }

      if (new Date() > user.otpExpiresAt) {
        res.status(400).json({
          success: false,
          message: "OTP has expired. Please request a new one.",
        });
        return;
      }

      if (user.otpCode !== otp) {
        res.status(400).json({
          success: false,
          message: "Invalid OTP code. Please check and try again.",
        });
        return;
      }
    }

    // Role-based portal access control: If verifying on Vendor Portal, established Customer accounts are denied
    if (role === "vendor") {
      if (user.role === "customer" || user.role === "organizer") {
        if (user.isPhoneVerified && user.name && !user.name.startsWith("Guest (")) {
          res.status(403).json({
            success: false,
            message: "Access Denied: This account is registered as a Customer. Please sign in via the Customer Portal, or register a new Vendor Partner listing.",
          });
          return;
        }
      }
    }

    // Mark verified
    user.isPhoneVerified = true;
    user.otpCode = undefined;
    user.otpExpiresAt = undefined;
    if (name && (!user.name || user.name.startsWith("Guest ("))) {
      user.name = name;
    }

    const assignedRole = role === "organizer" ? "customer" : role;
    if (assignedRole) {
      if (!user.role || user.name?.startsWith("Guest (")) {
        user.role = assignedRole;
        if (assignedRole === "vendor" && (!user.kycStatus || user.kycStatus === "verified")) {
          user.kycStatus = "pending";
        }
      }
    }

    if (businessName) {
      if (!user.businessName) user.businessName = businessName;
      if (!user.companyName) user.companyName = businessName;
    }

    await user.save();

    const token = user.generateAuthToken();

    res.status(200).json({
      success: true,
      message: "Phone number verified successfully",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          kycStatus: user.kycStatus || (user.role === "vendor" ? "pending" : "verified"),
          companyName: user.companyName,
          businessName: user.businessName || user.companyName,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        kycStatus: req.user.kycStatus || (req.user.role === "vendor" ? "pending" : "verified"),
        companyName: req.user.companyName,
        businessName: req.user.businessName || req.user.companyName,
        avatarUrl: req.user.avatarUrl,
        isPhoneVerified: req.user.isPhoneVerified,
        isEmailVerified: req.user.isEmailVerified,
        referralCode: req.user.referralCode,
        referralCredits: req.user.referralCredits || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const { name, email, phone, companyName, avatarUrl } = req.body;
    const user = req.user;

    if (email && email.toLowerCase() !== user.email?.toLowerCase()) {
      const existingEmail = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: user._id },
      });
      if (existingEmail) {
        res.status(400).json({
          success: false,
          message: "This email address is already in use by another account.",
        });
        return;
      }
      user.email = email.toLowerCase();
    }

    if (phone && phone !== user.phone) {
      const existingPhone = await User.findOne({
        phone,
        _id: { $ne: user._id },
      });
      if (existingPhone) {
        res.status(400).json({
          success: false,
          message: "This phone number is already registered to another account.",
        });
        return;
      }
      user.phone = phone;
    }

    if (name) user.name = name;
    if (companyName !== undefined) user.companyName = companyName;
    if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          companyName: user.companyName,
          avatarUrl: user.avatarUrl,
          isPhoneVerified: user.isPhoneVerified,
          isEmailVerified: user.isEmailVerified,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }

    if (user.password) {
      if (!currentPassword) {
        res.status(400).json({
          success: false,
          message: "Current password is required to set a new password.",
        });
        return;
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        res.status(400).json({
          success: false,
          message: "Current password does not match our records.",
        });
        return;
      }
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/wishlist
 * Returns the authenticated user's saved venues list and IDs.
 */
export const getWishlist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const user = await User.findById(req.user._id).populate({
      path: "savedVenues",
      match: { isActive: true, status: { $nin: ["under_review", "rejected", "draft"] } },
    });

    const venues = (user?.savedVenues || []) as any[];
    const savedIds = venues.map((v) => String(v._id || v));

    res.status(200).json({
      success: true,
      count: venues.length,
      savedIds,
      data: venues.map((v) => ({
        ...v.toObject(),
        id: String(v._id),
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/wishlist/:venueId
 * Toggles a venue in the authenticated user's savedVenues wishlist.
 */
export const toggleWishlist = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    const venueId = String(req.params.venueId || "");
    if (!mongoose.Types.ObjectId.isValid(venueId)) {
      res.status(400).json({ success: false, message: "Invalid Venue ID format." });
      return;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found." });
      return;
    }

    const currentIds = (user.savedVenues || []).map((id) => id.toString());
    const existsIndex = currentIds.indexOf(venueId);
    let isSaved = false;

    if (existsIndex >= 0) {
      user.savedVenues = (user.savedVenues || []).filter(
        (id) => id.toString() !== venueId
      );
      isSaved = false;
    } else {
      user.savedVenues = [
        ...(user.savedVenues || []),
        new mongoose.Types.ObjectId(venueId),
      ];
      isSaved = true;
    }

    await user.save();

    res.status(200).json({
      success: true,
      isSaved,
      savedIds: (user.savedVenues || []).map((id) => id.toString()),
      message: isSaved ? "Venue saved to your wishlist." : "Venue removed from your wishlist.",
    });
  } catch (error) {
    next(error);
  }
};

