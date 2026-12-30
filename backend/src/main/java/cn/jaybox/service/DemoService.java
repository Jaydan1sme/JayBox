package cn.jaybox.service;

import cn.jaybox.dto.RecordRequest;
import cn.jaybox.dto.RuleRequest;
import cn.jaybox.entity.GameRecord;
import cn.jaybox.mapper.RecordMapper;
import cn.jaybox.mapper.RuleMapper;
import cn.jaybox.vo.RecordView;
import cn.jaybox.vo.RuleView;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
@Profile("!production & (development | test)")
public class DemoService {
    private static final String OWNER = "local-demo";
    private final RecordMapper records;
    private final RuleMapper rules;

    public DemoService(RecordMapper records, RuleMapper rules) {
        this.records = records;
        this.rules = rules;
    }

    public List<RuleView> rules() { return rules.forOwner(OWNER); }

    public RuleView saveRule(String rank, RuleRequest request) {
        RuleView rule = new RuleView(rank, request.title().strip(), request.description().strip());
        rules.save(OWNER, rule);
        return rule;
    }

    public RecordView create(RecordRequest request) {
        GameRecord row = new GameRecord();
        row.setOwnerId(OWNER);
        row.setGameCode(request.game());
        row.setResult(request.result().strip());
        row.setCreatedAt(LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MILLIS));
        records.insert(row);
        return view(row);
    }

    public List<RecordView> recent(String game, int limit) {
        return records.recent(OWNER, game, limit).stream().map(DemoService::view).toList();
    }

    private static RecordView view(GameRecord row) {
        return new RecordView(row.getId(), row.getGameCode(), row.getResult(), row.getCreatedAt().toInstant(ZoneOffset.UTC));
    }
}

