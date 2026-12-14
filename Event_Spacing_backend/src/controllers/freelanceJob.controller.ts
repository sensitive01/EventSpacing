import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { FreelanceJob, IFreelanceJob } from "../models/FreelanceJob";
import { Booking } from "../models/Booking";

function serializeJob(job: IFreelanceJob, viewerId?: string | null) {
  const isOwner = Boolean(viewerId && job.userId.toString() === viewerId);
  const isAcceptedApplicant = Boolean(
    viewerId &&
      job.applicants.some(
        (a) => a.userId?.toString() === viewerId && a.status === "accepted"
      )
  );
  const canSeeContact =
    job.contactSharing === "public" || isOwner || isAcceptedApplicant;

  return {
    id: job._id.toString(),
    bookingId: job.bookingId ? job.bookingId.toString() : null,
    postedByName: job.postedByName,
    venueName: job.venueName || "",
    postDetails: job.postDetails,
    requiresExperience: job.requiresExperience,
    category: job.category || "",
    preferredLanguage: job.preferredLanguage || "",
    contactSharing: job.contactSharing,
    contactPhone: canSeeContact ? job.contactPhone || "" : "",
    contactEmail: canSeeContact ? job.contactEmail || "" : "",
    voiceNoteDataUrl: job.voiceNoteDataUrl || "",
    location: job.location || "",
    eventDate: job.eventDate || "",
    status: job.status,
    applicantsCount: job.applicants.length,
    isOwner,
    hasApplied: Boolean(
      viewerId && job.applicants.some((a) => a.userId?.toString() === viewerId)
    ),
    isAccepted: isAcceptedApplicant,
    applicants: isOwner
      ? job.applicants.map((a) => ({
          id: a._id.toString(),
          name: a.name,
          phone: a.phone,
          email: a.email,
          note: a.note || "",
          status: a.status,
          createdAt: a.createdAt,
        }))
      : [],
    createdAt: job.createdAt,
  };
}

/**
 * GET /api/freelance-jobs
 * Public list of open freelance jobs with optional category, location, and date filters.
 */
export const getFreelanceJobs = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { category, location, date } = req.query as Record<
      string,
      string | undefined
    >;

    const filter: Record<string, unknown> = { status: { $ne: "closed" } };
    if (category && category !== "All Roles") {
      filter.category = { $regex: category.trim(), $options: "i" };
    }
    if (location) {
      filter.location = { $regex: location.trim(), $options: "i" };
    }
    if (date) {
      filter.eventDate = date.trim();
    }

    const jobs = await FreelanceJob.find(filter).sort({ createdAt: -1 }).limit(100);
    const viewerId = req.user?._id?.toString() || null;

    res.json({
      success: true,
      data: jobs.map((job) => serializeJob(job, viewerId)),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/freelance-jobs/:id
 * Fetch a single freelance job (includes applicants when caller is the job owner).
 */
export const getFreelanceJobById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid job ID." });
      return;
    }

    const job = await FreelanceJob.findById(id);
    if (!job) {
      res.status(404).json({ success: false, message: "Freelance job not found." });
      return;
    }

    const viewerId = req.user?._id?.toString() || null;
    res.json({
      success: true,
      data: serializeJob(job, viewerId),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/freelance-jobs
 * Creates a freelance job. Restricted to users who have at least one non-cancelled booking.
 */
export const createFreelanceJob = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?._id) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const userId = req.user._id;
    const hasBooking = await Booking.exists({
      userId,
      status: { $ne: "cancelled" },
    });

    if (!hasBooking) {
      res.status(403).json({
        success: false,
        message:
          "Only customers who have completed a booking can post freelance jobs.",
      });
      return;
    }

    const {
      bookingId,
      postDetails,
      requiresExperience = false,
      category = "",
      preferredLanguage = "",
      contactSharing = "on_accept",
      contactPhone = "",
      contactEmail = "",
      voiceNoteDataUrl = "",
      location = "",
      eventDate = "",
    } = req.body || {};

    const cleanDetails = String(postDetails || "").trim();
    if (!cleanDetails) {
      res.status(400).json({
        success: false,
        message: "Please enter post details for the freelance job.",
      });
      return;
    }

    const needsExp = Boolean(requiresExperience);
    const cleanCategory = String(category || "").trim();
    if (needsExp && !cleanCategory) {
      res.status(400).json({
        success: false,
        message: "Please specify a category when specific experience is required.",
      });
      return;
    }

    let resolvedVenueName = "";
    let resolvedLocation = String(location || "").trim();
    let resolvedEventDate = String(eventDate || "").trim();
    let resolvedBookingId: mongoose.Types.ObjectId | null = null;

    if (bookingId && mongoose.Types.ObjectId.isValid(String(bookingId))) {
      const booking = await Booking.findOne({
        _id: bookingId,
        userId,
        status: { $ne: "cancelled" },
      });
      if (booking) {
        resolvedBookingId = booking._id as mongoose.Types.ObjectId;
        resolvedVenueName = booking.venueName || "";
        if (!resolvedLocation) {
          resolvedLocation = booking.locality || booking.city || "";
        }
        if (!resolvedEventDate) {
          resolvedEventDate = booking.eventDate || "";
        }
      }
    }

    const job = await FreelanceJob.create({
      userId,
      bookingId: resolvedBookingId,
      postedByName: req.user.name || "Event Host",
      venueName: resolvedVenueName,
      postDetails: cleanDetails,
      requiresExperience: needsExp,
      category: needsExp ? cleanCategory : "",
      preferredLanguage: String(preferredLanguage || "").trim(),
      contactSharing: contactSharing === "public" ? "public" : "on_accept",
      contactPhone: String(contactPhone || req.user.phone || "").trim(),
      contactEmail: String(contactEmail || req.user.email || "").trim(),
      voiceNoteDataUrl: String(voiceNoteDataUrl || "").trim(),
      location: resolvedLocation,
      eventDate: resolvedEventDate,
    });

    res.status(201).json({
      success: true,
      data: serializeJob(job, userId.toString()),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/freelance-jobs/:id/apply
 * Allows any user/freelancer to apply for a posted job.
 */
export const applyToFreelanceJob = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id || "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: "Invalid job ID." });
      return;
    }

    const job = await FreelanceJob.findById(id);
    if (!job) {
      res.status(404).json({ success: false, message: "Freelance job not found." });
      return;
    }

    const { name, phone, email = "", note = "" } = req.body || {};
    const cleanName = String(name || req.user?.name || "").trim();
    const cleanPhone = String(phone || req.user?.phone || "").trim();

    if (!cleanName || !cleanPhone) {
      res.status(400).json({
        success: false,
        message: "Please provide your name and phone number to apply.",
      });
      return;
    }

    job.applicants.push({
      _id: new mongoose.Types.ObjectId(),
      userId: req.user?._id || null,
      name: cleanName,
      phone: cleanPhone,
      email: String(email || req.user?.email || "").trim(),
      note: String(note || "").trim(),
      status: "pending",
      createdAt: new Date(),
    });

    await job.save();

    res.status(201).json({
      success: true,
      message: "Application submitted! The job host will review your details.",
      data: serializeJob(job, req.user?._id?.toString() || null),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/freelance-jobs/:id/applicants/:applicantId/accept
 * Job owner accepts an applicant and shares contact details.
 */
export const acceptFreelanceApplicant = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?._id) {
      res.status(401).json({ success: false, message: "Authentication required." });
      return;
    }

    const id = String(req.params.id || "");
    const applicantId = String(req.params.applicantId || "");
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(applicantId)
    ) {
      res.status(400).json({ success: false, message: "Invalid ID." });
      return;
    }

    const job = await FreelanceJob.findById(id);
    if (!job) {
      res.status(404).json({ success: false, message: "Freelance job not found." });
      return;
    }

    if (job.userId.toString() !== req.user._id.toString()) {
      res.status(403).json({
        success: false,
        message: "Only the job host can accept applicants.",
      });
      return;
    }

    const applicant = job.applicants.find(
      (a) => a._id.toString() === applicantId
    );
    if (!applicant) {
      res.status(404).json({ success: false, message: "Applicant not found." });
      return;
    }

    applicant.status = "accepted";
    await job.save();

    res.json({
      success: true,
      data: serializeJob(job, req.user._id.toString()),
    });
  } catch (err) {
    next(err);
  }
};
