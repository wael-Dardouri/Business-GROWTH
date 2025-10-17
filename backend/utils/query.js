// backend/utils/query.js
function getQueryOptions(req, { defaultSort = '-createdAt', searchable = [] } = {}) {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 100);
  const skip = (page - 1) * limit;

  let sort = defaultSort;
  if (req.query.sort && typeof req.query.sort === 'string') sort = req.query.sort;

  // Build search filter from q across searchable fields
  const q = (req.query.q || '').trim();
  let searchFilter = {};
  if (q && searchable.length) {
    searchFilter = {
      $or: searchable.map((field) => ({ [field]: { $regex: q, $options: 'i' } }))
    };
  }

  return { page, limit, skip, sort, searchFilter };
}

module.exports = { getQueryOptions };
