const mongoose = require("mongoose");

const leadSchema = new mongoose.Schema(
  {
    facebook_leadgen_id: String,
    created_time: String,
    field_data: Array,
    raw: Object,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lead", leadSchema);
