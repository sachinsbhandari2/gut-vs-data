// Copied from `python pipeline/model.py backtest`, run on Dec 22, 2026. Never edit these by hand
// without running it again. These are test results, not live picks.
export const BACKTEST = {
  games: 4124,
  from: "October 2023",
  through: "December 21, 2026",
  methods: [
    { name: "Full-data model", right: 2782 },
    { name: "Simple model", right: 2741 },
    { name: "Pick the better record", right: 2666 },
    { name: "Pick the home team", right: 2241 },
  ],
  disagreed: 333,
  fullRightWhenDisagreed: 187,
  gapLow: 0.15,
  gapHigh: 1.87,
  confidence: [
    { name: "80 or more out of 100", right: 516, games: 608 },
    { name: "70 to 80", right: 713, games: 941 },
    { name: "60 to 70", right: 767, games: 1170 },
    { name: "50 to 60", right: 786, games: 1405 },
  ],
};
