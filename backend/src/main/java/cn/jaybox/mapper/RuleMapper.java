package cn.jaybox.mapper;

import cn.jaybox.vo.RuleView;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import java.util.List;

@Mapper
public interface RuleMapper {
    @Select("SELECT rank_code, title, description FROM card_rule ORDER BY sort_order")
    List<RuleView> defaults();

    @Select("""
            SELECT c.rank_code, COALESCE(p.title, c.title) AS title,
                   COALESCE(p.description, c.description) AS description
              FROM card_rule c
              LEFT JOIN party_card_rule p ON p.rank_code = c.rank_code AND p.owner_id = #{owner}
             ORDER BY c.sort_order
            """)
    List<RuleView> forOwner(String owner);

    @Insert("""
            INSERT INTO party_card_rule (owner_id, rank_code, title, description)
            VALUES (#{owner}, #{rule.rank}, #{rule.title}, #{rule.description})
            ON DUPLICATE KEY UPDATE title = #{rule.title}, description = #{rule.description}
            """)
    int save(String owner, RuleView rule);
}

