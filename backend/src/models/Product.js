const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    marathiName: {
      type: String,
      trim: true,
      default: '',
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    subCategory: {
      type: String,
      trim: true,
      default: '',
    },
    productType: {
      type: String,
      enum: ['plant', 'nursery_product', 'equipment', 'accessory'],
      default: 'equipment',
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      default: 'Aai Nursery',
      index: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    mrp: {
      type: Number,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 25,
    },
    unit: {
      type: String,
      default: 'Piece',
    },
    shortDescription: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    specifications: [
      {
        label: String,
        value: String,
      },
    ],
    images: [
      {
        type: String,
      },
    ],
    tags: [{ type: String }],
    badge: {
      type: String,
      enum: ['NEW', 'FEATURED', 'TOP SELLER', 'BEST VALUE', ''],
      default: '',
    },
    isNewArrival: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isTopSeller: { type: Boolean, default: false },
    rating: { type: Number, default: 4.7, min: 0, max: 5 },
    reviewCount: { type: Number, default: 12 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', marathiName: 'text', shortDescription: 'text', category: 'text', brand: 'text' });

module.exports = mongoose.model('Product', productSchema);
