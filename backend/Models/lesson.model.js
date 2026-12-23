import mongoose from "mongoose";

const lessonSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Lesson title is required"],
      trim: true,
      minlength: [3, "Title must contain at least 3 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
    },

    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Module",
      required: [true, "Module reference is required"],
    },

    order: {
      type: Number,
      required: [true, "Lesson order is required"],
      min: [1, "Lesson order must be at least 1"],
    },

    type: {
      type: String,
      enum: ["video", "article", "resource"],
      default: "article",
    },

    content: {
      type: String,
      default: "",
    },

    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },

    resourceUrl: {
      type: String,
      trim: true,
      default: "",
    },

    duration: {
      type: Number,
      default: 0,
      min: [0, "Duration cannot be negative"],
    },

    isPreview: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

lessonSchema.index(
  { moduleId: 1, order: 1 },
  { unique: true }
);

const Lesson = mongoose.model("Lesson", lessonSchema);

export default Lesson;
