package cn.jaybox.mapper;

import cn.jaybox.entity.GameRecord;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import java.util.List;

@Mapper
public interface RecordMapper extends BaseMapper<GameRecord> {
    @Select("""
            <script>
            SELECT id, owner_id, game_code, result, created_at
              FROM game_record WHERE owner_id = #{owner}
              <if test="game != null">AND game_code = #{game}</if>
             ORDER BY id DESC LIMIT #{limit}
            </script>
            """)
    List<GameRecord> recent(String owner, String game, int limit);
}

