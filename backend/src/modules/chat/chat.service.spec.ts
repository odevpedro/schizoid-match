import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { ChatService } from './chat.service';
import { ChatMessage } from './entities/chat-message.entity';
import { Match } from '../matching/entities/match.entity';
import { User } from '../users/entities/user.entity';
import { NotificationService } from '../notifications/notification.service';
import { AuditService } from '../audit/audit.service';

describe('ChatService', () => {
  let service: ChatService;
  let matchRepo: Repository<Match>;
  let messageRepo: Repository<ChatMessage>;

  const mockMatch = {
    id: 'match-1',
    userId1: 'user-1',
    userId2: 'user-2',
    status: 'active',
  };

  const mockAuditService = {
    record: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: getRepositoryToken(ChatMessage), useClass: Repository },
        { provide: getRepositoryToken(Match), useClass: Repository },
        { provide: getRepositoryToken(User), useValue: { findOne: jest.fn() } },
        { provide: NotificationService, useValue: { send: jest.fn() } },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    matchRepo = module.get(getRepositoryToken(Match));
    messageRepo = module.get(getRepositoryToken(ChatMessage));
  });

  it('should validate match access for participant', async () => {
    jest.spyOn(matchRepo, 'findOne').mockResolvedValue(mockMatch as any);
    const result = await service.validateMatchAccess('match-1', 'user-1');
    expect(result).toBe(true);
  });

  it('should reject match access for non-participant', async () => {
    jest.spyOn(matchRepo, 'findOne').mockResolvedValue(mockMatch as any);
    const result = await service.validateMatchAccess('match-1', 'user-3');
    expect(result).toBe(false);
  });

  it('should reject match access for inactive match', async () => {
    jest.spyOn(matchRepo, 'findOne').mockResolvedValue({ ...mockMatch, status: 'blocked' } as any);
    const result = await service.validateMatchAccess('match-1', 'user-1');
    expect(result).toBe(false);
  });

  it('counts only messages sent since local midnight for the daily limit', async () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 5, 10, 16, 30));
    try {
      jest.spyOn(matchRepo, 'findOne').mockResolvedValue(mockMatch as Match);
      const count = jest.spyOn(messageRepo, 'count').mockResolvedValue(Number.MAX_SAFE_INTEGER);
      await expect(service.sendMessage('user-1', { matchId: 'match-1', message: 'Hello' }))
        .rejects.toThrow('Daily message limit');
      expect(count).toHaveBeenCalledWith({
        where: { senderId: 'user-1', timestamp: MoreThanOrEqual(new Date(2026, 5, 10)) },
      });
    } finally {
      jest.useRealTimers();
    }
  });

  it('should return wellness suggestions deterministically', () => {
    const suggestions = service.getWellnessSuggestions('match-1');
    const suggestionsAgain = service.getWellnessSuggestions('match-1');
    expect(suggestions).toEqual(suggestionsAgain);
    expect(suggestions.length).toBe(3);
  });
});
