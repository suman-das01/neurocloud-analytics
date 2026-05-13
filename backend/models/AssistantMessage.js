import mongoose from 'mongoose';

const assistantMessageSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 12000
    },
    metadata: {
      model: {
        type: String,
        default: ''
      },
      generated: {
        type: Boolean,
        default: false
      },
      promptLabel: {
        type: String,
        default: ''
      }
    }
  },
  {
    timestamps: true
  }
);

assistantMessageSchema.index({ owner: 1, createdAt: -1 });

const AssistantMessage = mongoose.model('AssistantMessage', assistantMessageSchema);

export default AssistantMessage;
