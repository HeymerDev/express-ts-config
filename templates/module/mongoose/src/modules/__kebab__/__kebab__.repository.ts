import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import type { __Singular__ } from './__kebab__.schemas.js';
import type { __Plural__Repository } from './__kebab__.service.js';

interface __Singular__Document {
  // A UUID instead of an ObjectId, so ids look the same with every database.
  _id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

const __Singular__Model = mongoose.model(
  '__Singular__',
  new mongoose.Schema<__Singular__Document>(
    {
      _id: { type: String, default: () => randomUUID() },
      name: { type: String, required: true },
    },
    { collection: '__table__', timestamps: true, versionKey: false },
  ),
);

function to__Singular__({ _id, ...fields }: __Singular__Document): __Singular__ {
  return { id: _id, ...fields };
}

/** __Plural__ in MongoDB through Mongoose (collection `__table__`). */
export const __plural__Repository: __Plural__Repository = {
  list: async () => {
    const items = await __Singular__Model.find().sort({ createdAt: 1 }).lean();
    return items.map(to__Singular__);
  },

  findById: async (id) => {
    const item = await __Singular__Model.findById(id).lean();
    return item ? to__Singular__(item) : undefined;
  },

  create: async (input) => {
    const item = await __Singular__Model.create(input);
    return to__Singular__(item.toObject());
  },

  update: async (id, input) => {
    const item = await __Singular__Model
      .findByIdAndUpdate(id, input, {
        new: true,
        runValidators: true,
      })
      .lean();
    return item ? to__Singular__(item) : undefined;
  },

  remove: async (id) => {
    const { deletedCount } = await __Singular__Model.deleteOne({ _id: id });
    return deletedCount > 0;
  },
};
