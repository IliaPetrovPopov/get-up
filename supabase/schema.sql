-- GET UP - Hero Achievement Tracker Database Schema
-- Run this SQL in your Supabase SQL Editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  access_key VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(100),
  avatar_url TEXT,
  hero_title VARCHAR(100) DEFAULT 'Rising Hero',
  is_king BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert the 7 predefined access keys
INSERT INTO users (access_key) VALUES
  ('HERO-ALPHA-7X9K'),
  ('HERO-BRAVE-3M2P'),
  ('HERO-COSMIC-8Q4R'),
  ('HERO-DELTA-5N6T'),
  ('HERO-EAGLE-2W8Y'),
  ('HERO-FORCE-9J3V'),
  ('HERO-GLORY-4L1Z');

-- ============================================
-- ACHIEVEMENTS TABLE
-- ============================================
CREATE TABLE achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name_en VARCHAR(255) NOT NULL,
  name_bg VARCHAR(255) NOT NULL,
  category VARCHAR(50) NOT NULL,
  difficulty VARCHAR(20) NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  points INTEGER NOT NULL CHECK (points >= 1 AND points <= 3),
  is_custom BOOLEAN DEFAULT FALSE,
  is_approved BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_difficulty ON achievements(difficulty);
CREATE INDEX idx_achievements_custom ON achievements(is_custom, is_approved);

-- ============================================
-- USER ACHIEVEMENTS (Completed achievements)
-- ============================================
CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  points_earned INTEGER NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_date DATE DEFAULT CURRENT_DATE,
  UNIQUE(user_id, achievement_id, completed_date)
);

CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_date ON user_achievements(completed_at);

-- ============================================
-- WEEKLY SCORES
-- ============================================
CREATE TABLE weekly_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  total_points INTEGER DEFAULT 0,
  bonus_points INTEGER DEFAULT 0,
  rank INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, week_start)
);

CREATE INDEX idx_weekly_scores_week ON weekly_scores(week_start, week_end);

-- ============================================
-- MONTHLY RANKINGS
-- ============================================
CREATE TABLE monthly_rankings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL,
  total_points INTEGER DEFAULT 0,
  weekly_bonus_points INTEGER DEFAULT 0,
  rank INTEGER,
  is_king BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, month, year)
);

CREATE INDEX idx_monthly_rankings_period ON monthly_rankings(year, month);

-- ============================================
-- CUSTOM ACHIEVEMENT VOTES
-- ============================================
CREATE TABLE custom_achievement_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  achievement_id UUID NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  approved BOOLEAN NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(achievement_id, user_id)
);

-- ============================================
-- PRIZE SUGGESTIONS
-- ============================================
CREATE TABLE prize_suggestions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  suggestion_en TEXT NOT NULL,
  suggestion_bg TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_prize_suggestions_period ON prize_suggestions(year, month);

-- ============================================
-- PRIZE VOTES
-- ============================================
CREATE TABLE prize_votes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  suggestion_id UUID NOT NULL REFERENCES prize_suggestions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(suggestion_id, user_id)
);

-- ============================================
-- VIEWS FOR COMMON QUERIES
-- ============================================

-- Daily achievement count per user
CREATE OR REPLACE VIEW daily_achievement_counts AS
SELECT
  user_id,
  completed_date as completion_date,
  COUNT(*) as achievement_count,
  SUM(points_earned) as total_points
FROM user_achievements
GROUP BY user_id, completed_date;

-- Weekly leaderboard view
CREATE OR REPLACE VIEW weekly_leaderboard AS
SELECT
  u.id as user_id,
  u.name,
  u.avatar_url,
  u.hero_title,
  u.is_king,
  COALESCE(ws.total_points, 0) as weekly_points,
  COALESCE(ws.bonus_points, 0) as bonus_points,
  ws.week_start,
  ws.week_end
FROM users u
LEFT JOIN weekly_scores ws ON u.id = ws.user_id
WHERE u.name IS NOT NULL;

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to check daily achievement limit
CREATE OR REPLACE FUNCTION check_daily_limit()
RETURNS TRIGGER AS $$
DECLARE
  daily_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO daily_count
  FROM user_achievements
  WHERE user_id = NEW.user_id
  AND completed_date = NEW.completed_date;

  IF daily_count >= 20 THEN
    RAISE EXCEPTION 'Daily achievement limit (20) reached';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for daily limit check
CREATE TRIGGER check_daily_achievement_limit
BEFORE INSERT ON user_achievements
FOR EACH ROW
EXECUTE FUNCTION check_daily_limit();

-- Function to update weekly scores
CREATE OR REPLACE FUNCTION update_weekly_score()
RETURNS TRIGGER AS $$
DECLARE
  week_start_date DATE;
  week_end_date DATE;
BEGIN
  -- Calculate week boundaries (Monday to Sunday)
  week_start_date := date_trunc('week', NEW.completed_date)::date;
  week_end_date := week_start_date + INTERVAL '6 days';

  -- Insert or update weekly score
  INSERT INTO weekly_scores (user_id, week_start, week_end, total_points)
  VALUES (NEW.user_id, week_start_date, week_end_date, NEW.points_earned)
  ON CONFLICT (user_id, week_start)
  DO UPDATE SET
    total_points = weekly_scores.total_points + NEW.points_earned,
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update weekly scores on achievement completion
CREATE TRIGGER update_weekly_score_on_achievement
AFTER INSERT ON user_achievements
FOR EACH ROW
EXECUTE FUNCTION update_weekly_score();

-- Function to check if custom achievement should be approved
CREATE OR REPLACE FUNCTION check_custom_approval()
RETURNS TRIGGER AS $$
DECLARE
  approve_count INTEGER;
  total_voters INTEGER;
BEGIN
  -- Count approvals
  SELECT COUNT(*) INTO approve_count
  FROM custom_achievement_votes
  WHERE achievement_id = NEW.achievement_id AND approved = TRUE;

  -- Count total voters (excluding creator)
  SELECT COUNT(*) INTO total_voters
  FROM users
  WHERE name IS NOT NULL
  AND id != (SELECT created_by FROM achievements WHERE id = NEW.achievement_id);

  -- If majority approves (at least 4 out of 6)
  IF approve_count >= 4 THEN
    UPDATE achievements
    SET is_approved = TRUE
    WHERE id = NEW.achievement_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for custom achievement approval
CREATE TRIGGER check_custom_achievement_approval
AFTER INSERT ON custom_achievement_votes
FOR EACH ROW
EXECUTE FUNCTION check_custom_approval();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_achievement_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prize_votes ENABLE ROW LEVEL SECURITY;

-- Policies for anonymous access (since we're using access keys, not Supabase auth)
CREATE POLICY "Allow all access to users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all access to achievements" ON achievements FOR ALL USING (true);
CREATE POLICY "Allow all access to user_achievements" ON user_achievements FOR ALL USING (true);
CREATE POLICY "Allow all access to weekly_scores" ON weekly_scores FOR ALL USING (true);
CREATE POLICY "Allow all access to monthly_rankings" ON monthly_rankings FOR ALL USING (true);
CREATE POLICY "Allow all access to custom_achievement_votes" ON custom_achievement_votes FOR ALL USING (true);
CREATE POLICY "Allow all access to prize_suggestions" ON prize_suggestions FOR ALL USING (true);
CREATE POLICY "Allow all access to prize_votes" ON prize_votes FOR ALL USING (true);

-- ============================================
-- SEED DATA: ACHIEVEMENTS
-- ============================================

-- EASY ACHIEVEMENTS (1 point)

-- Health & Body
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Drink a full glass of water after waking up', 'Изпий пълна чаша вода след събуждане', 'health', 'easy', 1),
('Drink 2 liters of water today', 'Изпий 2 литра вода днес', 'health', 'easy', 1),
('Stretch for 5 minutes', 'Разтягай се 5 минути', 'health', 'easy', 1),
('Take a 10-minute walk', 'Направи 10-минутна разходка', 'health', 'easy', 1),
('Stand up and move every hour', 'Ставай и се движи всеки час', 'health', 'easy', 1),
('Do 10 push-ups', 'Направи 10 лицеви опори', 'health', 'easy', 1),
('Do 20 squats', 'Направи 20 клека', 'health', 'easy', 1),
('Hold a plank for 30 seconds', 'Задръж планк за 30 секунди', 'health', 'easy', 1),
('Wash your face morning and night', 'Измий лицето си сутрин и вечер', 'health', 'easy', 1),
('Brush and floss your teeth', 'Измий зъбите си и използвай конец', 'health', 'easy', 1),
('Take vitamins', 'Вземи витамини', 'health', 'easy', 1),
('Sleep at least 7 hours', 'Спи поне 7 часа', 'health', 'easy', 1),
('Open a window for fresh air', 'Отвори прозорец за свеж въздух', 'health', 'easy', 1),
('Take deep breaths for 2 minutes', 'Дишай дълбоко 2 минути', 'health', 'easy', 1),
('Practice good posture for 10 minutes', 'Практикувай добра стойка 10 минути', 'health', 'easy', 1);

-- Mind & Mental Health
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Write down 1 thing you are grateful for', 'Запиши 1 нещо, за което си благодарен', 'mental', 'easy', 1),
('Smile at yourself in the mirror', 'Усмихни се на себе си в огледалото', 'mental', 'easy', 1),
('Avoid negative self-talk today', 'Избягвай негативни мисли за себе си днес', 'mental', 'easy', 1),
('Take 5 slow deep breaths', 'Вземи 5 бавни дълбоки вдишвания', 'mental', 'easy', 1),
('Listen to calming music', 'Слушай успокояваща музика', 'mental', 'easy', 1),
('Spend 5 minutes in silence', 'Прекарай 5 минути в тишина', 'mental', 'easy', 1),
('Meditate for 3 minutes', 'Медитирай 3 минути', 'mental', 'easy', 1),
('Write down today mood', 'Запиши днешното си настроение', 'mental', 'easy', 1),
('Read 1 inspirational quote', 'Прочети 1 вдъхновяващ цитат', 'mental', 'easy', 1),
('Avoid checking your phone for 30 minutes', 'Избягвай телефона си 30 минути', 'mental', 'easy', 1);

-- Productivity
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Make your bed', 'Оправи леглото си', 'productivity', 'easy', 1),
('Clean your desk', 'Почисти бюрото си', 'productivity', 'easy', 1),
('Organize your backpack or bag', 'Подреди раницата или чантата си', 'productivity', 'easy', 1),
('Write a to-do list', 'Напиши списък със задачи', 'productivity', 'easy', 1),
('Complete 1 small task', 'Завърши 1 малка задача', 'productivity', 'easy', 1),
('Answer all important messages', 'Отговори на всички важни съобщения', 'productivity', 'easy', 1),
('Clear 10 emails', 'Изчисти 10 имейла', 'productivity', 'easy', 1),
('Set tomorrow alarm intentionally', 'Настрой аларма за утре съзнателно', 'productivity', 'easy', 1),
('Prepare clothes for tomorrow', 'Подготви дрехи за утре', 'productivity', 'easy', 1),
('Review today goals', 'Прегледай днешните си цели', 'productivity', 'easy', 1);

-- Learning & Growth
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Read 2 pages of a book', 'Прочети 2 страници от книга', 'learning', 'easy', 1),
('Watch a 5-minute educational video', 'Гледай 5-минутно образователно видео', 'learning', 'easy', 1),
('Learn 1 new word', 'Научи 1 нова дума', 'learning', 'easy', 1),
('Practice a foreign language for 5 minutes', 'Практикувай чужд език 5 минути', 'learning', 'easy', 1),
('Take notes on something new', 'Вземи си бележки за нещо ново', 'learning', 'easy', 1),
('Ask a curious question', 'Задай любопитен въпрос', 'learning', 'easy', 1),
('Google something you do not understand', 'Потърси нещо, което не разбираш', 'learning', 'easy', 1),
('Read 1 article', 'Прочети 1 статия', 'learning', 'easy', 1),
('Review old notes', 'Прегледай стари бележки', 'learning', 'easy', 1),
('Listen to a podcast snippet', 'Слушай откъс от подкаст', 'learning', 'easy', 1);

-- Social & Personal
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Send a kind message to someone', 'Изпрати мило съобщение на някого', 'social', 'easy', 1),
('Compliment someone', 'Направи комплимент на някого', 'social', 'easy', 1),
('Say thank you intentionally', 'Кажи благодаря съзнателно', 'social', 'easy', 1),
('Smile at a stranger', 'Усмихни се на непознат', 'social', 'easy', 1),
('Check in on a friend', 'Провери как е приятел', 'social', 'easy', 1),
('Hug someone or yourself', 'Прегърни някого или себе си', 'social', 'easy', 1),
('Avoid gossip today', 'Избягвай клюки днес', 'social', 'easy', 1),
('Be on time', 'Бъди навреме', 'social', 'easy', 1),
('Hold the door for someone', 'Задръж вратата за някого', 'social', 'easy', 1),
('Say no when needed', 'Кажи не когато е нужно', 'social', 'easy', 1);

-- Digital & Lifestyle
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Delete 10 old photos', 'Изтрий 10 стари снимки', 'digital', 'easy', 1),
('Uninstall 1 unused app', 'Деинсталирай 1 неизползвано приложение', 'digital', 'easy', 1),
('Clean phone notifications', 'Почисти известията на телефона', 'digital', 'easy', 1),
('Limit social media to 30 minutes', 'Ограничи социалните мрежи до 30 минути', 'digital', 'easy', 1),
('Charge your devices early', 'Зареди устройствата си рано', 'digital', 'easy', 1),
('Back up files', 'Направи резервно копие на файлове', 'digital', 'easy', 1),
('Clean your browser tabs', 'Затвори ненужните табове в браузъра', 'digital', 'easy', 1),
('Change one weak password', 'Смени една слаба парола', 'digital', 'easy', 1),
('Log expenses for today', 'Запиши разходите за днес', 'digital', 'easy', 1),
('Turn off screens 30 min before bed', 'Изключи екраните 30 мин преди сън', 'digital', 'easy', 1);

-- MEDIUM ACHIEVEMENTS (2 points)

-- Fitness & Health
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Go for a 30-minute walk', 'Направи 30-минутна разходка', 'fitness', 'medium', 2),
('Do a full body workout', 'Направи тренировка за цялото тяло', 'fitness', 'medium', 2),
('Go to the gym', 'Отиди на фитнес', 'fitness', 'medium', 2),
('Run 3 km', 'Изтичай 3 км', 'fitness', 'medium', 2),
('Do yoga or mobility for 20 minutes', 'Направи йога или мобилност 20 минути', 'fitness', 'medium', 2),
('Stretch after workout', 'Разтегни се след тренировка', 'fitness', 'medium', 2),
('Prepare a healthy meal', 'Приготви здравословно ястие', 'health', 'medium', 2),
('Avoid sugar today', 'Избягвай захар днес', 'health', 'medium', 2),
('Avoid fast food today', 'Избягвай бързо хранене днес', 'health', 'medium', 2),
('Track calories', 'Проследявай калории', 'health', 'medium', 2),
('Drink only water today', 'Пий само вода днес', 'health', 'medium', 2),
('Cook instead of ordering food', 'Готви вместо да поръчваш', 'health', 'medium', 2),
('Eat 5 servings of fruits/vegetables', 'Яж 5 порции плодове/зеленчуци', 'health', 'medium', 2),
('Go to bed before midnight', 'Легни преди полунощ', 'health', 'medium', 2),
('Cold or contrast shower', 'Студен или контрастен душ', 'health', 'medium', 2);

-- Mental & Emotional
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Meditate for 10 minutes', 'Медитирай 10 минути', 'mental', 'medium', 2),
('Journal for 1 full page', 'Пиши дневник 1 цяла страница', 'mental', 'medium', 2),
('Write down 3 gratitudes', 'Запиши 3 неща за които си благодарен', 'mental', 'medium', 2),
('Identify a negative habit', 'Идентифицирай негативен навик', 'mental', 'medium', 2),
('Practice mindfulness while eating', 'Практикувай осъзнатост докато ядеш', 'mental', 'medium', 2),
('Spend 30 minutes without phone', 'Прекарай 30 минути без телефон', 'mental', 'medium', 2),
('Read about mental health', 'Чети за психично здраве', 'mental', 'medium', 2),
('Forgive someone mentally', 'Прости на някого мислено', 'mental', 'medium', 2),
('Forgive yourself', 'Прости на себе си', 'mental', 'medium', 2),
('Avoid complaining all day', 'Избягвай оплаквания цял ден', 'mental', 'medium', 2);

-- Productivity & Focus
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Complete your most important task', 'Завърши най-важната си задача', 'productivity', 'medium', 2),
('Work deeply for 60 minutes', 'Работи концентрирано 60 минути', 'productivity', 'medium', 2),
('Finish a postponed task', 'Довърши отложена задача', 'productivity', 'medium', 2),
('Plan tomorrow in detail', 'Планирай утре детайлно', 'productivity', 'medium', 2),
('Review weekly goals', 'Прегледай седмичните цели', 'productivity', 'medium', 2),
('Declutter a room', 'Разчисти стая', 'productivity', 'medium', 2),
('Clean your email inbox', 'Почисти входящата поща', 'productivity', 'medium', 2),
('Organize digital files', 'Подреди дигиталните файлове', 'productivity', 'medium', 2),
('Stick to a schedule', 'Придържай се към график', 'productivity', 'medium', 2),
('Avoid multitasking', 'Избягвай многозадачност', 'productivity', 'medium', 2);

-- Learning & Skills
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Read 20 pages', 'Прочети 20 страници', 'learning', 'medium', 2),
('Practice a skill for 30 minutes', 'Практикувай умение 30 минути', 'learning', 'medium', 2),
('Learn something outside your comfort zone', 'Научи нещо извън комфортната си зона', 'learning', 'medium', 2),
('Watch a full educational video', 'Гледай цяло образователно видео', 'learning', 'medium', 2),
('Take structured notes', 'Води структурирани бележки', 'learning', 'medium', 2),
('Practice coding, writing or art', 'Практикувай програмиране, писане или изкуство', 'learning', 'medium', 2),
('Solve a challenging problem', 'Реши предизвикателен проблем', 'learning', 'medium', 2),
('Learn about finance', 'Учи за финанси', 'learning', 'medium', 2),
('Practice memory or logic games', 'Играй игри за памет или логика', 'learning', 'medium', 2),
('Teach someone something', 'Научи някого на нещо', 'learning', 'medium', 2);

-- Social & Life
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Have a meaningful conversation', 'Води смислен разговор', 'social', 'medium', 2),
('Meet a friend', 'Срещни се с приятел', 'social', 'medium', 2),
('Call a family member', 'Обади се на член от семейството', 'social', 'medium', 2),
('Network with someone new', 'Свържи се с нов човек', 'social', 'medium', 2),
('Resolve a misunderstanding', 'Разреши недоразумение', 'social', 'medium', 2),
('Help someone without expecting return', 'Помогни на някого без очакване', 'social', 'medium', 2),
('Set a personal boundary', 'Постави лична граница', 'social', 'medium', 2),
('Express appreciation deeply', 'Изрази дълбока благодарност', 'social', 'medium', 2),
('Listen without interrupting', 'Слушай без да прекъсваш', 'social', 'medium', 2),
('Be fully present in conversation', 'Бъди напълно присъстващ в разговор', 'social', 'medium', 2);

-- Financial & Responsibility
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Track all expenses', 'Проследи всички разходи', 'financial', 'medium', 2),
('Save money today', 'Спести пари днес', 'financial', 'medium', 2),
('Review subscriptions', 'Прегледай абонаментите', 'financial', 'medium', 2),
('Cancel an unnecessary subscription', 'Откажи ненужен абонамент', 'financial', 'medium', 2),
('Create a budget', 'Създай бюджет', 'financial', 'medium', 2),
('Read about investing', 'Чети за инвестиране', 'financial', 'medium', 2),
('Compare prices before buying', 'Сравни цени преди покупка', 'financial', 'medium', 2),
('Avoid impulse spending', 'Избягвай импулсивно харчене', 'financial', 'medium', 2),
('Pay a bill early', 'Плати сметка предварително', 'financial', 'medium', 2),
('Plan financial goals', 'Планирай финансови цели', 'financial', 'medium', 2);

-- HARD ACHIEVEMENTS (3 points)

-- Physical & Discipline
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Wake up at 5-6 AM', 'Събуди се в 5-6 сутринта', 'fitness', 'hard', 3),
('Train despite low motivation', 'Тренирай въпреки ниска мотивация', 'fitness', 'hard', 3),
('Run 5-10 km', 'Изтичай 5-10 км', 'fitness', 'hard', 3),
('Complete a tough workout', 'Завърши тежка тренировка', 'fitness', 'hard', 3),
('Go to gym plus cardio', 'Фитнес плюс кардио', 'fitness', 'hard', 3),
('Follow diet perfectly today', 'Следвай диета перфектно днес', 'health', 'hard', 3),
('No sugar and no junk food', 'Без захар и без бързо хранене', 'health', 'hard', 3),
('10000+ steps', '10000+ стъпки', 'fitness', 'hard', 3),
('Cold shower only', 'Само студен душ', 'health', 'hard', 3),
('Stretch 30 minutes', 'Разтягай се 30 минути', 'fitness', 'hard', 3);

-- Mental Strength
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Meditate for 30 minutes', 'Медитирай 30 минути', 'mental', 'hard', 3),
('Journal deeply about emotions', 'Пиши дневник дълбоко за емоции', 'mental', 'hard', 3),
('Face a fear today', 'Изправи се срещу страх днес', 'mental', 'hard', 3),
('Have a difficult conversation', 'Води труден разговор', 'mental', 'hard', 3),
('Stay calm in a stressful situation', 'Остани спокоен в стресова ситуация', 'mental', 'hard', 3),
('No complaining or negativity', 'Без оплаквания или негативизъм', 'mental', 'hard', 3),
('Digital detox for a full day', 'Дигитална детоксикация цял ден', 'mental', 'hard', 3),
('Sit alone with thoughts for 30 min', 'Седи сам с мислите си 30 мин', 'mental', 'hard', 3),
('Practice radical honesty', 'Практикувай радикална честност', 'mental', 'hard', 3),
('Accept uncomfortable truth', 'Приеми неудобна истина', 'mental', 'hard', 3);

-- Productivity & Mastery
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('3-4 hours of deep work', '3-4 часа дълбока работа', 'productivity', 'hard', 3),
('Finish a big project milestone', 'Завърши важен етап от проект', 'productivity', 'hard', 3),
('Eliminate a major distraction', 'Елиминирай голямо разсейване', 'productivity', 'hard', 3),
('Say no to something tempting', 'Кажи не на нещо примамливо', 'productivity', 'hard', 3),
('Stick to routine all day', 'Придържай се към рутина цял ден', 'productivity', 'hard', 3),
('Work without music or phone', 'Работи без музика или телефон', 'productivity', 'hard', 3),
('Complete all planned tasks', 'Завърши всички планирани задачи', 'productivity', 'hard', 3),
('Plan next 30 days', 'Планирай следващите 30 дни', 'productivity', 'hard', 3),
('Review long-term goals', 'Прегледай дългосрочни цели', 'productivity', 'hard', 3),
('Improve a system or process', 'Подобри система или процес', 'productivity', 'hard', 3);

-- Learning & Growth
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Learn a completely new concept', 'Научи напълно нова концепция', 'learning', 'hard', 3),
('Study 2+ hours', 'Учи 2+ часа', 'learning', 'hard', 3),
('Write 1000+ words', 'Напиши 1000+ думи', 'learning', 'hard', 3),
('Build something (code, art, design)', 'Създай нещо (код, изкуство, дизайн)', 'learning', 'hard', 3),
('Publish something publicly', 'Публикувай нещо публично', 'learning', 'hard', 3),
('Practice deliberate skill training', 'Практикувай целенасочено обучение', 'learning', 'hard', 3),
('Get feedback and apply it', 'Получи обратна връзка и я приложи', 'learning', 'hard', 3),
('Read a full book chapter deeply', 'Прочети цяла глава от книга дълбоко', 'learning', 'hard', 3),
('Teach or mentor someone', 'Учи или менторствай някого', 'learning', 'hard', 3),
('Learn from failure', 'Научи от провал', 'learning', 'hard', 3);

-- Social & Courage
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Speak in public', 'Говори публично', 'social', 'hard', 3),
('Initiate a hard conversation', 'Започни труден разговор', 'social', 'hard', 3),
('Ask for help', 'Поискай помощ', 'social', 'hard', 3),
('Admit a mistake', 'Признай грешка', 'social', 'hard', 3),
('Apologize sincerely', 'Извини се искрено', 'social', 'hard', 3),
('Lead a group or activity', 'Води група или дейност', 'social', 'hard', 3),
('Stand up for yourself', 'Застани за себе си', 'social', 'hard', 3),
('Help someone significantly', 'Помогни на някого значително', 'social', 'hard', 3),
('Set a firm boundary', 'Постави твърда граница', 'social', 'hard', 3),
('Cut off a toxic habit or person', 'Отсечи токсичен навик или човек', 'social', 'hard', 3);

-- Financial & Life Control
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Create a full financial plan', 'Създай пълен финансов план', 'financial', 'hard', 3),
('Start an emergency fund', 'Започни спешен фонд', 'financial', 'hard', 3),
('Invest money', 'Инвестирай пари', 'financial', 'hard', 3),
('Negotiate a price or salary', 'Преговаряй цена или заплата', 'financial', 'hard', 3),
('Start a side project', 'Започни страничен проект', 'financial', 'hard', 3),
('Apply for a job or opportunity', 'Кандидатствай за работа или възможност', 'financial', 'hard', 3),
('Learn about taxes or legal topics', 'Учи за данъци или правни теми', 'financial', 'hard', 3),
('Review life insurance or pension', 'Прегледай застраховка или пенсия', 'financial', 'hard', 3),
('Build long-term plan', 'Създай дългосрочен план', 'financial', 'hard', 3),
('Delay gratification intentionally', 'Отложи удоволствие съзнателно', 'financial', 'hard', 3);

-- CHALLENGE ACHIEVEMENTS
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Perfect routine day', 'Перфектен рутинен ден', 'challenge', 'hard', 3),
('No phone for first hour', 'Без телефон първия час', 'challenge', 'medium', 2),
('No phone before bed', 'Без телефон преди сън', 'challenge', 'medium', 2),
('7-day habit streak', '7-дневна поредица навик', 'challenge', 'hard', 3),
('14-day streak', '14-дневна поредица', 'challenge', 'hard', 3),
('30-day streak', '30-дневна поредица', 'challenge', 'hard', 3),
('Complete 5 achievements in one day', 'Завърши 5 постижения за ден', 'challenge', 'medium', 2),
('Complete 10 achievements in one day', 'Завърши 10 постижения за ден', 'challenge', 'hard', 3),
('Do something uncomfortable daily', 'Прави нещо неудобно всеки ден', 'challenge', 'hard', 3),
('Act despite fear', 'Действай въпреки страх', 'challenge', 'hard', 3);

-- CREATIVE ACHIEVEMENTS
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Write a poem', 'Напиши стихотворение', 'creative', 'medium', 2),
('Draw or sketch', 'Рисувай или скицирай', 'creative', 'medium', 2),
('Play an instrument', 'Свири на инструмент', 'creative', 'medium', 2),
('Dance freely', 'Танцувай свободно', 'creative', 'easy', 1),
('Sing out loud', 'Пей на глас', 'creative', 'easy', 1),
('Create something original', 'Създай нещо оригинално', 'creative', 'hard', 3),
('Try a new hobby', 'Пробвай ново хоби', 'creative', 'medium', 2),
('Take creative photos', 'Направи креативни снимки', 'creative', 'medium', 2),
('Build a mini project', 'Създай мини проект', 'creative', 'hard', 3),
('Express yourself artistically', 'Изрази се артистично', 'creative', 'medium', 2);

-- SELF-RESPECT & IDENTITY
INSERT INTO achievements (name_en, name_bg, category, difficulty, points) VALUES
('Keep a promise to yourself', 'Спази обещание към себе си', 'mental', 'medium', 2),
('Say no without guilt', 'Кажи не без вина', 'mental', 'medium', 2),
('Choose long-term over short-term', 'Избери дългосрочно пред краткосрочно', 'mental', 'medium', 2),
('Act according to your values', 'Действай според ценностите си', 'mental', 'medium', 2);

-- ============================================
-- GRANT PERMISSIONS
-- ============================================
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;
