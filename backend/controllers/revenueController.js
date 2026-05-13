import Revenue from '../models/Revenue.js';
import { asyncHandler, escapeRegex, parsePagination } from '../utils/helpers.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitDashboardUpdate } from '../services/analyticsService.js';
import { getOrSetCache } from '../services/cacheService.js';

export const createRevenue = asyncHandler(async (req, res) => {
  const revenue = await Revenue.create({
    workspaceName: req.user.workspace?.name || '',
    ...req.body,
    owner: req.user._id
  });

  emitDashboardUpdate(req, 'revenue:created', revenue);

  res.status(201).json({
    success: true,
    message: 'Revenue record created successfully.',
    data: revenue
  });
});

export const getRevenue = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 12, 100);
  const search = req.query.search?.trim();
  const filters = { owner: req.user._id };

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filters.$or = [
      { title: pattern },
      { campaignName: pattern },
      { source: pattern },
      { notes: pattern }
    ];
  }

  const [revenue, totalCount] = await Promise.all([
    Revenue.find(filters).sort({ periodStart: -1 }).skip(skip).limit(limit).lean(),
    Revenue.countDocuments(filters)
  ]);

  res.status(200).json({
    success: true,
    count: revenue.length,
    totalCount,
    pagination: {
      page,
      limit,
      total: totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      hasNextPage: skip + revenue.length < totalCount,
      hasPreviousPage: page > 1
    },
    data: revenue
  });
});

export const getRevenueById = asyncHandler(async (req, res) => {
  const revenue = await Revenue.findOne({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!revenue) {
    throw new AppError('Revenue record not found.', 404);
  }

  res.status(200).json({
    success: true,
    data: revenue
  });
});

export const updateRevenue = asyncHandler(async (req, res) => {
  const revenue = await Revenue.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!revenue) {
    throw new AppError('Revenue record not found.', 404);
  }

  emitDashboardUpdate(req, 'revenue:updated', revenue);

  res.status(200).json({
    success: true,
    message: 'Revenue record updated successfully.',
    data: revenue
  });
});

export const deleteRevenue = asyncHandler(async (req, res) => {
  const revenue = await Revenue.findOneAndDelete({
    _id: req.params.id,
    owner: req.user._id
  });

  if (!revenue) {
    throw new AppError('Revenue record not found.', 404);
  }

  emitDashboardUpdate(req, 'revenue:deleted', { id: revenue._id });

  res.status(200).json({
    success: true,
    message: 'Revenue record deleted successfully.'
  });
});

export const getRevenueSummary = asyncHandler(async (req, res) => {
  const cacheKey = `dashboard:${req.user._id}:revenue-summary`;
  const summary = await getOrSetCache(cacheKey, 8000, async () => {
    const revenue = await Revenue.find({ owner: req.user._id }).lean();

    const totals = revenue.reduce(
      (accumulator, item) => {
        accumulator.totalRevenue += item.amount;
        accumulator.totalExpenses += item.expenses;
        accumulator.totalProfit += item.profit;
        return accumulator;
      },
      {
        totalRevenue: 0,
        totalExpenses: 0,
        totalProfit: 0
      }
    );

    return {
      ...totals,
      records: revenue.length
    };
  });

  res.status(200).json({
    success: true,
    data: summary
  });
});
