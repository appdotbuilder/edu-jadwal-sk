import { serial, text, pgTable, timestamp, integer, boolean, date, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const slotTypeEnum = pgEnum('slot_type', ['belajar', 'sholat_dhuha', 'istirahat', 'shalat_dzuhur', 'halaqoh_quran', 'program_pembiasaan', 'upacara']);

// Schools table
export const schoolsTable = pgTable('schools', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  npsn: text('npsn').notNull().unique(),
  address: text('address').notNull(),
  principal_name: text('principal_name').notNull(),
  principal_nip: text('principal_nip').notNull(),
  logo_url: text('logo_url'),
  letterhead_url: text('letterhead_url'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Teachers table
export const teachersTable = pgTable('teachers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  nip_nuptk: text('nip_nuptk').notNull().unique(),
  start_date: date('start_date').notNull(),
  education: text('education').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Subjects table
export const subjectsTable = pgTable('subjects', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  time_allocation: integer('time_allocation').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Classes table
export const classesTable = pgTable('classes', {
  id: serial('id').primaryKey(),
  level: integer('level').notNull(),
  group: text('group').notNull(),
  name: text('name').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Academic Years table
export const academicYearsTable = pgTable('academic_years', {
  id: serial('id').primaryKey(),
  year: text('year').notNull(),
  semester: integer('semester').notNull(),
  curriculum: text('curriculum').notNull(),
  total_time_allocation: integer('total_time_allocation').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Additional Tasks table
export const additionalTasksTable = pgTable('additional_tasks', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  equivalent: integer('equivalent').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// JTM Assignments table (Pembagian JTM)
export const jtmAssignmentsTable = pgTable('jtm_assignments', {
  id: serial('id').primaryKey(),
  academic_year_id: integer('academic_year_id').notNull().references(() => academicYearsTable.id, { onDelete: 'cascade' }),
  class_id: integer('class_id').notNull().references(() => classesTable.id, { onDelete: 'cascade' }),
  subject_id: integer('subject_id').notNull().references(() => subjectsTable.id, { onDelete: 'cascade' }),
  teacher_id: integer('teacher_id').notNull().references(() => teachersTable.id, { onDelete: 'cascade' }),
  time_allocation: integer('time_allocation').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Additional Task Assignments table (Pembagian Tugas Tambahan)
export const additionalTaskAssignmentsTable = pgTable('additional_task_assignments', {
  id: serial('id').primaryKey(),
  additional_task_id: integer('additional_task_id').notNull().references(() => additionalTasksTable.id, { onDelete: 'cascade' }),
  teacher_id: integer('teacher_id').notNull().references(() => teachersTable.id, { onDelete: 'cascade' }),
  academic_year_id: integer('academic_year_id').notNull().references(() => academicYearsTable.id, { onDelete: 'cascade' }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Schedule Templates table
export const scheduleTemplatesTable = pgTable('schedule_templates', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Time Slots table
export const timeSlotsTable = pgTable('time_slots', {
  id: serial('id').primaryKey(),
  template_id: integer('template_id').notNull().references(() => scheduleTemplatesTable.id, { onDelete: 'cascade' }),
  day: text('day').notNull(),
  period: integer('period').notNull(),
  start_time: text('start_time').notNull(),
  end_time: text('end_time').notNull(),
  duration: integer('duration').notNull(),
  slot_type: slotTypeEnum('slot_type').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Schedules table
export const schedulesTable = pgTable('schedules', {
  id: serial('id').primaryKey(),
  class_id: integer('class_id').notNull().references(() => classesTable.id, { onDelete: 'cascade' }),
  subject_id: integer('subject_id').references(() => subjectsTable.id, { onDelete: 'cascade' }),
  teacher_id: integer('teacher_id').references(() => teachersTable.id, { onDelete: 'cascade' }),
  time_slot_id: integer('time_slot_id').notNull().references(() => timeSlotsTable.id, { onDelete: 'cascade' }),
  academic_year_id: integer('academic_year_id').notNull().references(() => academicYearsTable.id, { onDelete: 'cascade' }),
  is_manual: boolean('is_manual').default(false).notNull(),
  is_locked: boolean('is_locked').default(false).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// SK Templates table
export const skTemplatesTable = pgTable('sk_templates', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  content: text('content').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const schoolsRelations = relations(schoolsTable, ({ many }) => ({
  // Schools can be referenced in SK documents generation
}));

export const teachersRelations = relations(teachersTable, ({ many }) => ({
  jtmAssignments: many(jtmAssignmentsTable),
  additionalTaskAssignments: many(additionalTaskAssignmentsTable),
  schedules: many(schedulesTable)
}));

export const subjectsRelations = relations(subjectsTable, ({ many }) => ({
  jtmAssignments: many(jtmAssignmentsTable),
  schedules: many(schedulesTable)
}));

export const classesRelations = relations(classesTable, ({ many }) => ({
  jtmAssignments: many(jtmAssignmentsTable),
  schedules: many(schedulesTable)
}));

export const academicYearsRelations = relations(academicYearsTable, ({ many }) => ({
  jtmAssignments: many(jtmAssignmentsTable),
  additionalTaskAssignments: many(additionalTaskAssignmentsTable),
  schedules: many(schedulesTable)
}));

export const additionalTasksRelations = relations(additionalTasksTable, ({ many }) => ({
  assignments: many(additionalTaskAssignmentsTable)
}));

export const jtmAssignmentsRelations = relations(jtmAssignmentsTable, ({ one }) => ({
  academicYear: one(academicYearsTable, {
    fields: [jtmAssignmentsTable.academic_year_id],
    references: [academicYearsTable.id]
  }),
  class: one(classesTable, {
    fields: [jtmAssignmentsTable.class_id],
    references: [classesTable.id]
  }),
  subject: one(subjectsTable, {
    fields: [jtmAssignmentsTable.subject_id],
    references: [subjectsTable.id]
  }),
  teacher: one(teachersTable, {
    fields: [jtmAssignmentsTable.teacher_id],
    references: [teachersTable.id]
  })
}));

export const additionalTaskAssignmentsRelations = relations(additionalTaskAssignmentsTable, ({ one }) => ({
  additionalTask: one(additionalTasksTable, {
    fields: [additionalTaskAssignmentsTable.additional_task_id],
    references: [additionalTasksTable.id]
  }),
  teacher: one(teachersTable, {
    fields: [additionalTaskAssignmentsTable.teacher_id],
    references: [teachersTable.id]
  }),
  academicYear: one(academicYearsTable, {
    fields: [additionalTaskAssignmentsTable.academic_year_id],
    references: [academicYearsTable.id]
  })
}));

export const scheduleTemplatesRelations = relations(scheduleTemplatesTable, ({ many }) => ({
  timeSlots: many(timeSlotsTable)
}));

export const timeSlotsRelations = relations(timeSlotsTable, ({ one, many }) => ({
  template: one(scheduleTemplatesTable, {
    fields: [timeSlotsTable.template_id],
    references: [scheduleTemplatesTable.id]
  }),
  schedules: many(schedulesTable)
}));

export const schedulesRelations = relations(schedulesTable, ({ one }) => ({
  class: one(classesTable, {
    fields: [schedulesTable.class_id],
    references: [classesTable.id]
  }),
  subject: one(subjectsTable, {
    fields: [schedulesTable.subject_id],
    references: [subjectsTable.id]
  }),
  teacher: one(teachersTable, {
    fields: [schedulesTable.teacher_id],
    references: [teachersTable.id]
  }),
  timeSlot: one(timeSlotsTable, {
    fields: [schedulesTable.time_slot_id],
    references: [timeSlotsTable.id]
  }),
  academicYear: one(academicYearsTable, {
    fields: [schedulesTable.academic_year_id],
    references: [academicYearsTable.id]
  })
}));

export const skTemplatesRelations = relations(skTemplatesTable, ({ many }) => ({
  // SK templates don't have direct relations but are used for document generation
}));

// TypeScript types for the table schemas
export type School = typeof schoolsTable.$inferSelect;
export type NewSchool = typeof schoolsTable.$inferInsert;

export type Teacher = typeof teachersTable.$inferSelect;
export type NewTeacher = typeof teachersTable.$inferInsert;

export type Subject = typeof subjectsTable.$inferSelect;
export type NewSubject = typeof subjectsTable.$inferInsert;

export type Class = typeof classesTable.$inferSelect;
export type NewClass = typeof classesTable.$inferInsert;

export type AcademicYear = typeof academicYearsTable.$inferSelect;
export type NewAcademicYear = typeof academicYearsTable.$inferInsert;

export type AdditionalTask = typeof additionalTasksTable.$inferSelect;
export type NewAdditionalTask = typeof additionalTasksTable.$inferInsert;

export type JtmAssignment = typeof jtmAssignmentsTable.$inferSelect;
export type NewJtmAssignment = typeof jtmAssignmentsTable.$inferInsert;

export type AdditionalTaskAssignment = typeof additionalTaskAssignmentsTable.$inferSelect;
export type NewAdditionalTaskAssignment = typeof additionalTaskAssignmentsTable.$inferInsert;

export type ScheduleTemplate = typeof scheduleTemplatesTable.$inferSelect;
export type NewScheduleTemplate = typeof scheduleTemplatesTable.$inferInsert;

export type TimeSlot = typeof timeSlotsTable.$inferSelect;
export type NewTimeSlot = typeof timeSlotsTable.$inferInsert;

export type Schedule = typeof schedulesTable.$inferSelect;
export type NewSchedule = typeof schedulesTable.$inferInsert;

export type SkTemplate = typeof skTemplatesTable.$inferSelect;
export type NewSkTemplate = typeof skTemplatesTable.$inferInsert;

// Export all tables for relation queries
export const tables = {
  schools: schoolsTable,
  teachers: teachersTable,
  subjects: subjectsTable,
  classes: classesTable,
  academicYears: academicYearsTable,
  additionalTasks: additionalTasksTable,
  jtmAssignments: jtmAssignmentsTable,
  additionalTaskAssignments: additionalTaskAssignmentsTable,
  scheduleTemplates: scheduleTemplatesTable,
  timeSlots: timeSlotsTable,
  schedules: schedulesTable,
  skTemplates: skTemplatesTable
};