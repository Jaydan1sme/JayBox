package cn.jaybox.controller;

import cn.jaybox.dto.RecordRequest;
import cn.jaybox.dto.RuleRequest;
import cn.jaybox.service.DemoService;
import cn.jaybox.vo.ApiResponse;
import cn.jaybox.vo.RecordView;
import cn.jaybox.vo.RuleView;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@Profile("!production & (development | test)")
public class DemoController {
    private final DemoService demo;

    public DemoController(DemoService demo) { this.demo = demo; }

    @GetMapping("/records")
    public ApiResponse<List<RecordView>> records(
            @RequestParam(required = false) @Pattern(regexp = "mines|dice|cards") String game,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int limit) {
        return ApiResponse.ok(demo.recent(game, limit));
    }

    @PostMapping("/records")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<RecordView> create(@Valid @RequestBody RecordRequest request) {
        return ApiResponse.ok(demo.create(request));
    }

    @PutMapping("/rules/{rank}")
    public ApiResponse<RuleView> saveRule(
            @PathVariable @Pattern(regexp = "A|[2-9]|10|J|Q|K") String rank,
            @Valid @RequestBody RuleRequest request) {
        return ApiResponse.ok(demo.saveRule(rank, request));
    }
}

