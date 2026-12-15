import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, fileId: { type: String, required: true } },
  { _id: false }
);

const categorySchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    description: String,
    image: String,

    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (value) => value.length === 0 || value.length === 1,
        message: "Categories can have only one image",
      },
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

categorySchema.index(
  { restaurantId: 1, slug: 1 },
  { unique: true }
);

const cachedCategoryModel = mongoose.models.Category;
if (cachedCategoryModel && cachedCategoryModel.schema.path("images")?.instance !== "Array") {
  delete mongoose.models.Category;
}

export default mongoose.models.Category ||
  mongoose.model("Category", categorySchema);
