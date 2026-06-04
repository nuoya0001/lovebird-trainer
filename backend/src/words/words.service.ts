/**
 * 训练词服务
 * 管理训练词汇的 CRUD 操作和查询
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Word } from './word.entity';
import { CreateWordDto, UpdateWordDto, QueryWordDto } from './word.dto';

@Injectable()
export class WordsService {
  constructor(
    @InjectRepository(Word)
    private readonly wordRepository: Repository<Word>,
  ) {}

  /**
   * 获取所有训练词（支持筛选）
   */
  async findAll(query?: QueryWordDto): Promise<Word[]> {
    const where: any = {};

    if (query?.enabled !== undefined) {
      where.enabled = query.enabled;
    }
    if (query?.category) {
      where.category = query.category;
    }
    if (query?.search) {
      where.text = Like(`%${query.search}%`);
    }

    return this.wordRepository.find({
      where,
      order: { priority: 'DESC', updatedAt: 'DESC' },
    });
  }

  /**
   * 根据 ID 获取单个训练词
   */
  async findOne(id: number): Promise<Word> {
    const word = await this.wordRepository.findOne({ where: { id } });
    if (!word) {
      throw new NotFoundException(`训练词 #${id} 不存在`);
    }
    return word;
  }

  /**
   * 获取所有启用的训练词（按优先级排序）
   */
  async findEnabled(): Promise<Word[]> {
    return this.wordRepository.find({
      where: { enabled: true },
      order: { priority: 'DESC', lastPlayedAt: 'ASC' },
    });
  }

  /**
   * 按类别获取启用的训练词
   */
  async findByCategories(categories: string[]): Promise<Word[]> {
    if (!categories || categories.length === 0) {
      return this.findEnabled();
    }
    return this.wordRepository.find({
      where: categories.map((cat) => ({
        enabled: true,
        category: cat as any,
      })),
      order: { priority: 'DESC' },
    });
  }

  /**
   * 创建训练词
   */
  async create(dto: CreateWordDto): Promise<Word> {
    const word = this.wordRepository.create(dto);
    return this.wordRepository.save(word);
  }

  /**
   * 更新训练词
   */
  async update(id: number, dto: UpdateWordDto): Promise<Word> {
    const word = await this.findOne(id);
    Object.assign(word, dto);
    return this.wordRepository.save(word);
  }

  /**
   * 启用/禁用训练词
   */
  async toggleEnabled(id: number): Promise<Word> {
    const word = await this.findOne(id);
    word.enabled = !word.enabled;
    return this.wordRepository.save(word);
  }

  /**
   * 删除训练词
   */
  async remove(id: number): Promise<void> {
    const result = await this.wordRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`训练词 #${id} 不存在`);
    }
  }

  /**
   * 记录播放次数
   */
  async recordPlay(wordId: number): Promise<void> {
    await this.wordRepository.increment({ id: wordId }, 'totalPlays', 1);
    await this.wordRepository.update(wordId, { lastPlayedAt: new Date() });
  }

  /**
   * 统计总数
   */
  async count(options?: { enabled?: boolean }): Promise<number> {
    return this.wordRepository.count({
      where: options as any,
    });
  }
}
