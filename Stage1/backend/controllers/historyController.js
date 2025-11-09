const HistoryLog = require('../models/HistoryLog');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');

exports.cleanOldHistory = async () => {
  try {
    const fourMonthsAgo = new Date();
    fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);
    
    await HistoryLog.deleteMany({ 
      deletedAt: { $lt: fourMonthsAgo }
    });
    console.log('Nettoyage des anciens historiques effectué');
  } catch (err) {
    console.error('Erreur lors du nettoyage:', err);
  }
};

module.exports = exports;