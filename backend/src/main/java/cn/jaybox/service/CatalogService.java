package cn.jaybox.service;

import cn.jaybox.mapper.ConfigMapper;
import cn.jaybox.mapper.RuleMapper;
import cn.jaybox.vo.ConfigView;
import cn.jaybox.vo.RuleView;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class CatalogService {
    private final ConfigMapper configs;
    private final RuleMapper rules;

    public CatalogService(ConfigMapper configs, RuleMapper rules) {
        this.configs = configs;
        this.rules = rules;
    }

    public ConfigView configs() { return new ConfigView("1.0", configs.games()); }
    public List<RuleView> rules() { return rules.defaults(); }
}

