package cn.jaybox.vo;

import java.time.Instant;

public record RecordView(long id, String game, String result, Instant createdAt) {}

