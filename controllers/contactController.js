const { validationResult } = require('express-validator');
const Contact = require('../models/Contact');

// ── POST /api/contact ─────────────────────────────────────────────────────
// Public — anyone can submit the contact form
const submitContact = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { firstName, lastName, email, phone, interestedIn, message } = req.body;

    // Capture IP for spam tracking (never sent back to client)
    const ipAddress =
      req.headers['x-forwarded-for']?.split(',')[0].trim() ||
      req.socket.remoteAddress;

    const contact = await Contact.create({
      firstName,
      lastName,
      email,
      phone,
      interestedIn,
      message,
      ipAddress,
      // Link to a user account if they're logged in
      user: req.user?._id || null,
    });

    res.status(201).json({
      success: true,
      message: "Message received! We'll get back to you within 24 hours.",
      data: {
        id: contact._id,
        name: `${contact.firstName} ${contact.lastName}`,
        email: contact.email,
        submittedAt: contact.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/contact ──────────────────────────────────────────────────────
// Admin only — list all submissions with filtering & pagination
const getContacts = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;

    const query = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);

    const [contacts, total] = await Promise.all([
      Contact.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate('user', 'firstName lastName email'),
      Contact.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      data: contacts,
    });
  } catch (err) {
    next(err);
  }
};

// ── PATCH /api/contact/:id/status ─────────────────────────────────────────
// Admin only — update a submission's status
const updateContactStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['new', 'read', 'replied', 'archived'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    res.status(200).json({ success: true, data: contact });
  } catch (err) {
    next(err);
  }
};

// ── DELETE /api/contact/:id ───────────────────────────────────────────────
// Admin only
const deleteContact = async (req, res, next) => {
  try {
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }
    res.status(200).json({ success: true, message: 'Submission deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = { submitContact, getContacts, updateContactStatus, deleteContact };
