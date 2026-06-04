/**
 * 训练词控制器
 * REST API: /api/words
 */

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { WordsService } from './words.service';
import { CreateWordDto, UpdateWordDto, QueryWordDto } from './word.dto';
import { Word } from './word.entity';

@Controller('words')
export class WordsController {
  constructor(private readonly wordsService: WordsService) {}

  /** 获取所有训练词 */
  @Get()
  findAll(@Query() query: QueryWordDto): Promise<Word[]> {
    return this.wordsService.findAll(query);
  }

  /** 获取单个训练词 */
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Word> {
    return this.wordsService.findOne(id);
  }

  /** 创建训练词 */
  @Post()
  create(@Body() dto: CreateWordDto): Promise<Word> {
    return this.wordsService.create(dto);
  }

  /** 更新训练词 */
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWordDto,
  ): Promise<Word> {
    return this.wordsService.update(id, dto);
  }

  /** 启用/禁用切换 */
  @Post(':id/toggle')
  toggleEnabled(@Param('id', ParseIntPipe) id: number): Promise<Word> {
    return this.wordsService.toggleEnabled(id);
  }

  /** 删除训练词 */
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.wordsService.remove(id);
  }

  /** 统计 */
  @Get('stats/count')
  async count() {
    const total = await this.wordsService.count();
    const enabled = await this.wordsService.count({ enabled: true });
    return { total, enabled };
  }
}
