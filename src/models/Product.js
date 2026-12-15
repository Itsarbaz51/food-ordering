import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, fileId: { type: String, required: true } },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: String,

    image: String,

    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (value) => value.length === 0 || (value.length >= 2 && value.length <= 5),
        message: "Products must have between 2 and 5 images",
      },
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    discountPrice: {
      type: Number,
      min: 0,
      default: null,
      validate: {
        validator: function (value) {
          return value == null || value <= this.price;
        },
        message: "Discount price cannot be greater than regular price",
      },
    },

    foodType: {
      type: String,
      enum: ["veg", "non_veg", "egg"],
      default: "veg",
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    preparationTime: {
      type: Number,
      default: 15,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ restaurantId: 1, categoryId: 1 });

const cachedProductModel = mongoose.models.Product;
if (cachedProductModel && cachedProductModel.schema.path("images")?.instance !== "Array") {
  delete mongoose.models.Product;
}

export default mongoose.models.Product ||
  mongoose.model("Product", productSchema);
