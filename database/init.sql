-- Run in the selected MySQL 8 database using a UTF-8 connection.
CREATE TABLE IF NOT EXISTS game_config (
    game_code VARCHAR(12) PRIMARY KEY,
    sort_order SMALLINT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_rule (
    rank_code VARCHAR(2) PRIMARY KEY,
    sort_order SMALLINT NOT NULL,
    title VARCHAR(16) NOT NULL,
    description VARCHAR(160) NOT NULL
);

CREATE TABLE IF NOT EXISTS party_card_rule (
    owner_id VARCHAR(64) NOT NULL,
    rank_code VARCHAR(2) NOT NULL,
    title VARCHAR(16) NOT NULL,
    description VARCHAR(160) NOT NULL,
    PRIMARY KEY (owner_id, rank_code),
    FOREIGN KEY (rank_code) REFERENCES card_rule (rank_code)
);

CREATE TABLE IF NOT EXISTS game_record (
    id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    owner_id VARCHAR(64) NOT NULL,
    game_code VARCHAR(12) NOT NULL,
    result VARCHAR(160) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    INDEX idx_record_owner_id (owner_id, id),
    INDEX idx_record_owner_game_id (owner_id, game_code, id),
    FOREIGN KEY (game_code) REFERENCES game_config (game_code)
);

INSERT IGNORE INTO game_config (game_code, sort_order) VALUES
    ('mines', 1), ('dice', 2), ('cards', 3);

-- Refresh the built-in catalog. Per-player overrides are in party_card_rule.
INSERT INTO card_rule (rank_code, sort_order, title, description) VALUES
    ('A', 1, '遮眼指人', '遮住一位玩家的眼睛，悄悄指向另一位玩家，问被遮眼的人「喝不喝？」答不喝，被指到的人就不用喝。答喝，被指到的人喝，喝多少、怎么喝由被遮眼的人决定。'),
    ('2', 2, '小姐牌', '抽到这张牌的人当小姐。任意一位玩家喝酒时，都可以叫小姐陪喝，直到下一位抽到 2 的人接任。'),
    ('3', 3, '逛三园', '选动物园、植物园或水果园。大家顺序说出该园里的一样东西，说不出或说重复的人喝。'),
    ('4', 4, '免死金牌', '可以留着用。轮到自己喝酒时，打出这张牌可抵挡一次，用完失效。'),
    ('5', 5, '照相机', '可以随时打出。喊「咔嚓」后其他人定格，最先动的人喝。用完失效。'),
    ('6', 6, '摸鼻子', '可以随时用。持牌人悄悄摸鼻子，其他人跟着摸，最后一个摸的人喝。用完失效。'),
    ('7', 7, '逢七拍手', '从 1 开始按顺序报数。遇到含 7 的数或 7 的倍数，拍手代替报数。拍手后改为反方向，接着往下数。'),
    ('8', 8, '厕所牌', '可以留着用。这一局想去厕所时可以打出这张牌，用完失效。'),
    ('9', 9, '自罚', '抽到这张牌的人自己喝。'),
    ('10', 10, '神经病', '抽到这张牌的人可以主动搭话，谁回应他，谁就喝。'),
    ('J', 11, '左边喝', '抽到这张牌的人左手边的玩家喝。'),
    ('Q', 12, '右边喝', '抽到这张牌的人右手边的玩家喝。'),
    ('K', 13, '传令牌', '第一个抽到 K 的人先喝，再定下一个抽到 K 的人怎么喝、喝多少。之后每位抽到 K 的人先按上一位定的方式喝，再给下一位定规则。')
ON DUPLICATE KEY UPDATE sort_order = VALUES(sort_order), title = VALUES(title), description = VALUES(description);
