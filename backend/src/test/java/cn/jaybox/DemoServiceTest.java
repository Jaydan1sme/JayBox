package cn.jaybox;

import cn.jaybox.dto.RuleRequest;
import cn.jaybox.mapper.RecordMapper;
import cn.jaybox.mapper.RuleMapper;
import cn.jaybox.service.DemoService;
import cn.jaybox.vo.RuleView;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class DemoServiceTest {
    @Test
    void savesTrimmedOverrideForServerDefinedDemoOwner() {
        RuleMapper rules = mock(RuleMapper.class);
        DemoService service = new DemoService(mock(RecordMapper.class), rules);
        RuleView expected = new RuleView("A", "邀请", "轮流说一种水果");
        assertEquals(expected, service.saveRule("A", new RuleRequest(" 邀请 ", " 轮流说一种水果 ")));
        verify(rules).save("local-demo", expected);
    }
}
