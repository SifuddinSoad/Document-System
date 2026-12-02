const ApiResponse = require('../utils/ApiResponse');

exports.getHealth = (req, res) => {
  res.status(200).json(new ApiResponse(200, { uptime: process.uptime() }, 'OK'));
};
