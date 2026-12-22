-- THE OWNER WRITES THIS FILE BY HAND. No AI-written SQL here. AI can explain an error, not write the query.
-- The two rows side by side are the Scoreboard: each model's live record, and how they compare.

-- The query: how is each model doing?
-- One row per model, with three columns: model, games, right_picks
--   * predictions has the win chance, games has the final score. Join them on the game.
--   * only count finished games (games.status) and predictions made before tipoff (predictions.kind = 'live')
--   * a model picks the home team when home_chance is 0.5 or higher
--   * a pick is right when it matches who actually won
-- Practice check: on the starter data, use kind = 'replay' instead of 'live'. You should get the numbers in docs/SQL_CHECK.md

-- write your query here


-- When it works, turn it into a view called model_record:
--   create view model_record with (security_invoker = true) as <your query>;
--   grant select on model_record to service_role;
