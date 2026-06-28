import { pgTable, serial, text, timestamp, varchar, integer, unique } from 'drizzle-orm/pg-core';

export const reactions = pgTable(
  'reactions',
  {
    id: serial('id').primaryKey(),
    pageSlug: varchar('page_slug', { length: 100 }).notNull(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    emoji: varchar('emoji', { length: 10 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [unique('reactions_user_page_emoji').on(t.pageSlug, t.userId, t.emoji)],
);

export const pageFeedback = pgTable(
  'page_feedback',
  {
    id: serial('id').primaryKey(),
    pageSlug: varchar('page_slug', { length: 100 }).notNull(),
    userId: varchar('user_id', { length: 255 }).notNull(),
    vote: integer('vote').notNull(), // 1 = helpful, -1 = not helpful
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [unique('feedback_user_page').on(t.pageSlug, t.userId)],
);

export const comments = pgTable('comments', {
  id: serial('id').primaryKey(),
  pageSlug: varchar('page_slug', { length: 100 }).notNull(),
  userId: varchar('user_id', { length: 255 }).notNull(),
  userName: varchar('user_name', { length: 255 }).notNull(),
  userAvatar: text('user_avatar'),
  body: text('body').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
