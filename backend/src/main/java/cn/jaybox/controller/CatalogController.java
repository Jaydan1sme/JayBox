package cn.jaybox.controller;

import cn.jaybox.service.CatalogService;
import cn.jaybox.service.DemoService;
import cn.jaybox.vo.ApiResponse;
import cn.jaybox.vo.ConfigView;
import cn.jaybox.vo.HealthView;
import cn.jaybox.vo.RuleView;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalog;
    private final Optional<DemoService> demo;

    public CatalogController(CatalogService catalog, Optional<DemoService> demo) {
        this.catalog = catalog;
        this.demo = demo;
    }

    @GetMapping("/health")
    public ApiResponse<HealthView> health() { return ApiResponse.ok(new HealthView("UP")); }

    @GetMapping("/configs")
    public ApiResponse<ConfigView> configs() { return ApiResponse.ok(catalog.configs()); }

    @GetMapping("/rules")
    public ApiResponse<List<RuleView>> rules() {
        return ApiResponse.ok(demo.map(DemoService::rules).orElseGet(catalog::rules));
    }
}

