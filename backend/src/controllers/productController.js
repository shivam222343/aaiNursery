const Product = require('../models/Product');
const { getCache, setCache, invalidatePattern } = require('../utils/cache');

async function getProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      subCategory = '',
      brand = '',
      productType = '',
      tab = '',
      sort = 'featured',
      page = 1,
      limit = 24,
    } = req.query;

    const cacheKey = `products:${JSON.stringify({
      search: search.trim(),
      category: category.trim(),
      subCategory: subCategory.trim(),
      brand: brand.trim(),
      productType: productType.trim(),
      tab: tab.trim(),
      sort,
      page: Number(page),
      limit: Number(limit),
    })}`;

    const cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    const query = { isActive: true };

    if (category && category.toLowerCase() !== 'all') {
      query.category = { $regex: `^${category.trim()}$`, $options: 'i' };
    }
    if (subCategory) {
      query.subCategory = { $regex: subCategory.trim(), $options: 'i' };
    }
    if (brand) {
      query.brand = { $regex: `^${brand.trim()}$`, $options: 'i' };
    }
    if (productType) {
      query.productType = productType.trim();
    }

    if (tab === 'new') {
      query.isNewArrival = true;
    } else if (tab === 'featured') {
      query.isFeatured = true;
    } else if (tab === 'top_sellers') {
      query.isTopSeller = true;
    }

    if (search && search.trim()) {
      const term = search.trim();
      query.$or = [
        { name: { $regex: term, $options: 'i' } },
        { marathiName: { $regex: term, $options: 'i' } },
        { category: { $regex: term, $options: 'i' } },
        { subCategory: { $regex: term, $options: 'i' } },
        { brand: { $regex: term, $options: 'i' } },
        { shortDescription: { $regex: term, $options: 'i' } },
        { tags: { $in: [new RegExp(term, 'i')] } },
      ];
    }

    let sortObj = { isFeatured: -1, createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    else if (sort === 'price_desc') sortObj = { price: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'rating') sortObj = { rating: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(60, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortObj).skip(skip).limit(limitNum).lean(),
      Product.countDocuments(query),
    ]);

    const responsePayload = {
      success: true,
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };

    await setCache(cacheKey, responsePayload, 180);
    res.json(responsePayload);
  } catch (error) {
    next(error);
  }
}

async function getProductBySlugOrId(req, res, next) {
  try {
    const { identifier } = req.params;
    const cacheKey = `product:${identifier}`;
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);
    const product = await Product.findOne(
      isObjectId ? { _id: identifier, isActive: true } : { slug: identifier, isActive: true }
    ).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const related = await Product.find({
      _id: { $ne: product._id },
      category: product.category,
      isActive: true,
    })
      .limit(4)
      .lean();

    const payload = { success: true, product, related };
    await setCache(cacheKey, payload, 300);
    res.json(payload);
  } catch (error) {
    next(error);
  }
}

async function getCatalogMeta(req, res, next) {
  try {
    const cacheKey = 'catalog:meta';
    const cached = await getCache(cacheKey);
    if (cached) {
      return res.json({ ...cached, fromCache: true });
    }

    const [categories, brands] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: '$category',
            productType: { $first: '$productType' },
            count: { $sum: 1 },
            image: { $first: { $arrayElemAt: ['$images', 0] } },
            subCategories: { $addToSet: '$subCategory' },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: '$brand',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
    ]);

    const payload = {
      success: true,
      categories: categories.map((c) => ({
        name: c._id,
        productType: c.productType,
        count: c.count,
        image: c.image || '',
        subCategories: (c.subCategories || []).filter(Boolean),
      })),
      brands: brands.map((b) => ({ name: b._id, count: b.count })),
    };

    await setCache(cacheKey, payload, 300);
    res.json(payload);
  } catch (error) {
    next(error);
  }
}

async function getAdminProducts(req, res, next) {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 }).lean();
    res.json({ success: true, products });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const payload = { ...req.body };
    if (!payload.slug && payload.name) {
      payload.slug = `${payload.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
    }
    const product = await Product.create(payload);
    await invalidatePattern('products:*');
    await invalidatePattern('catalog:*');
    res.status(201).json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    await invalidatePattern('products:*');
    await invalidatePattern('product:*');
    await invalidatePattern('catalog:*');
    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    await invalidatePattern('products:*');
    await invalidatePattern('product:*');
    await invalidatePattern('catalog:*');
    res.json({ success: true, message: 'Product deleted.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProducts,
  getProductBySlugOrId,
  getCatalogMeta,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
