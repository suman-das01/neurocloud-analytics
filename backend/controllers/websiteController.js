import TrackingEvent from '../models/TrackingEvent.js';
import TrackingSession from '../models/TrackingSession.js';
import Website from '../models/Website.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitDashboardUpdate } from '../services/analyticsService.js';
import {
  buildTrackerEmbedSnippet,
  buildTrackerUrl,
  buildTrackingWorkspaceSnapshot,
  createTrackingId
} from '../services/trackingService.js';
import { asyncHandler, escapeRegex, normalizeDomain, parsePagination } from '../utils/helpers.js';

const attachWebsiteMetadata = (req, websites, performanceRows = []) => {
  const performanceMap = new Map(
    performanceRows.map((row) => [row.websiteId?.toString() || row._id?.toString(), row])
  );

  return websites.map((website) => {
    const stats = performanceMap.get(website._id.toString());

    return {
      ...website,
      scriptUrl: buildTrackerUrl(req, website.trackingId),
      embedSnippet: buildTrackerEmbedSnippet(req, website.trackingId),
      stats: {
        pageViews: stats?.pageViews || 0,
        uniqueVisitors: stats?.uniqueVisitors || 0,
        sessions: stats?.sessions || 0,
        activeVisitors: stats?.activeVisitors || 0
      }
    };
  });
};

export const getWebsites = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 8, 100);
  const search = req.query.search?.trim();
  const filters = { owner: req.user._id };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filters.$or = [{ name: pattern }, { domain: pattern }, { trackingId: pattern }];
  }

  const [websiteRows, totalCount, trackingSnapshot] = await Promise.all([
    Website.find(filters).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Website.countDocuments(filters),
    buildTrackingWorkspaceSnapshot(req.user._id)
  ]);

  res.status(200).json({
    success: true,
    count: websiteRows.length,
    totalCount,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      hasNextPage: skip + websiteRows.length < totalCount,
      hasPreviousPage: page > 1
    },
    data: attachWebsiteMetadata(req, websiteRows, trackingSnapshot.websitePerformance)
  });
});

export const createWebsite = asyncHandler(async (req, res) => {
  const { name, domain } = req.body;

  if (!name || !domain) {
    throw new AppError('Website name and domain are required.', 400);
  }

  const normalizedDomain = normalizeDomain(domain);
  const existingWebsite = await Website.findOne({
    owner: req.user._id,
    domain: normalizedDomain
  }).lean();

  if (existingWebsite) {
    throw new AppError('A website with this domain already exists in your workspace.', 409);
  }

  let trackingId = createTrackingId();

  while (await Website.exists({ trackingId })) {
    trackingId = createTrackingId();
  }

  const website = await Website.create({
    owner: req.user._id,
    workspaceName: req.user.workspace?.name || '',
    name,
    domain: normalizedDomain,
    trackingId
  });

  emitDashboardUpdate(req, 'website:created', {
    websiteId: website._id,
    name: website.name,
    domain: website.domain
  });

  res.status(201).json({
    success: true,
    message: 'Website created successfully.',
    data: {
      ...website.toObject(),
      scriptUrl: buildTrackerUrl(req, website.trackingId),
      embedSnippet: buildTrackerEmbedSnippet(req, website.trackingId)
    }
  });
});

export const updateWebsite = asyncHandler(async (req, res) => {
  const website = await Website.findOne({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!website) {
    throw new AppError('Website not found.', 404);
  }

  if (req.body.name) {
    website.name = req.body.name;
  }

  if (req.body.domain) {
    const normalizedDomain = normalizeDomain(req.body.domain);
    const domainConflict = await Website.findOne({
      owner: req.user._id,
      domain: normalizedDomain,
      _id: { $ne: website._id }
    }).lean();

    if (domainConflict) {
      throw new AppError('A website with this domain already exists in your workspace.', 409);
    }

    website.domain = normalizedDomain;
  }

  if (req.body.isActive !== undefined) {
    website.isActive = Boolean(req.body.isActive);
  }

  await website.save();

  emitDashboardUpdate(req, 'website:updated', {
    websiteId: website._id,
    name: website.name,
    domain: website.domain,
    isActive: website.isActive
  });

  res.status(200).json({
    success: true,
    message: 'Website updated successfully.',
    data: {
      ...website.toObject(),
      scriptUrl: buildTrackerUrl(req, website.trackingId),
      embedSnippet: buildTrackerEmbedSnippet(req, website.trackingId)
    }
  });
});

export const deleteWebsite = asyncHandler(async (req, res) => {
  const website = await Website.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!website) {
    throw new AppError('Website not found.', 404);
  }

  await Promise.all([
    TrackingEvent.deleteMany({ website: website._id }),
    TrackingSession.deleteMany({ website: website._id })
  ]);

  emitDashboardUpdate(req, 'website:deleted', {
    websiteId: website._id,
    name: website.name
  });

  res.status(200).json({
    success: true,
    message: 'Website deleted successfully.'
  });
});
