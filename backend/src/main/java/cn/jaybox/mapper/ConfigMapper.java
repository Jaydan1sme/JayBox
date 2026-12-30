package cn.jaybox.mapper;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import java.util.List;

@Mapper
public interface ConfigMapper {
    @Select("SELECT game_code FROM game_config ORDER BY sort_order")
    List<String> games();
}

