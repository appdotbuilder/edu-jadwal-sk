import { z } from 'zod';

// School schema
export const schoolSchema = z.object({
  id: z.number(),
  name: z.string(),
  npsn: z.string(),
  address: z.string(),
  principal_name: z.string(),
  principal_nip: z.string(),
  logo_url: z.string().nullable(),
  letterhead_url: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type School = z.infer<typeof schoolSchema>;

export const createSchoolInputSchema = z.object({
  name: z.string(),
  npsn: z.string(),
  address: z.string(),
  principal_name: z.string(),
  principal_nip: z.string(),
  logo_url: z.string().nullable().optional(),
  letterhead_url: z.string().nullable().optional()
});

export type CreateSchoolInput = z.infer<typeof createSchoolInputSchema>;

export const updateSchoolInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  npsn: z.string().optional(),
  address: z.string().optional(),
  principal_name: z.string().optional(),
  principal_nip: z.string().optional(),
  logo_url: z.string().nullable().optional(),
  letterhead_url: z.string().nullable().optional()
});

export type UpdateSchoolInput = z.infer<typeof updateSchoolInputSchema>;

// Teacher schema
export const teacherSchema = z.object({
  id: z.number(),
  name: z.string(),
  nip_nuptk: z.string(),
  start_date: z.coerce.date(),
  education: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Teacher = z.infer<typeof teacherSchema>;

export const createTeacherInputSchema = z.object({
  name: z.string(),
  nip_nuptk: z.string(),
  start_date: z.string().or(z.date()),
  education: z.string()
});

export type CreateTeacherInput = z.infer<typeof createTeacherInputSchema>;

export const updateTeacherInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  nip_nuptk: z.string().optional(),
  start_date: z.string().or(z.date()).optional(),
  education: z.string().optional()
});

export type UpdateTeacherInput = z.infer<typeof updateTeacherInputSchema>;

// Subject schema
export const subjectSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  time_allocation: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Subject = z.infer<typeof subjectSchema>;

export const createSubjectInputSchema = z.object({
  code: z.string(),
  name: z.string(),
  time_allocation: z.number().int().nonnegative()
});

export type CreateSubjectInput = z.infer<typeof createSubjectInputSchema>;

export const updateSubjectInputSchema = z.object({
  id: z.number(),
  code: z.string().optional(),
  name: z.string().optional(),
  time_allocation: z.number().int().nonnegative().optional()
});

export type UpdateSubjectInput = z.infer<typeof updateSubjectInputSchema>;

// Class schema
export const classSchema = z.object({
  id: z.number(),
  level: z.number().int(),
  group: z.string(),
  name: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Class = z.infer<typeof classSchema>;

export const createClassInputSchema = z.object({
  level: z.number().int().positive(),
  group: z.string(),
  name: z.string()
});

export type CreateClassInput = z.infer<typeof createClassInputSchema>;

export const updateClassInputSchema = z.object({
  id: z.number(),
  level: z.number().int().positive().optional(),
  group: z.string().optional(),
  name: z.string().optional()
});

export type UpdateClassInput = z.infer<typeof updateClassInputSchema>;

// Academic Year schema
export const academicYearSchema = z.object({
  id: z.number(),
  year: z.string(),
  semester: z.number().int(),
  curriculum: z.string(),
  total_time_allocation: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AcademicYear = z.infer<typeof academicYearSchema>;

export const createAcademicYearInputSchema = z.object({
  year: z.string(),
  semester: z.number().int().min(1).max(2),
  curriculum: z.string(),
  total_time_allocation: z.number().int().positive()
});

export type CreateAcademicYearInput = z.infer<typeof createAcademicYearInputSchema>;

export const updateAcademicYearInputSchema = z.object({
  id: z.number(),
  year: z.string().optional(),
  semester: z.number().int().min(1).max(2).optional(),
  curriculum: z.string().optional(),
  total_time_allocation: z.number().int().positive().optional()
});

export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearInputSchema>;

// Additional Task schema
export const additionalTaskSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  equivalent: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AdditionalTask = z.infer<typeof additionalTaskSchema>;

export const createAdditionalTaskInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable().optional(),
  equivalent: z.number().int().nonnegative()
});

export type CreateAdditionalTaskInput = z.infer<typeof createAdditionalTaskInputSchema>;

export const updateAdditionalTaskInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  equivalent: z.number().int().nonnegative().optional()
});

export type UpdateAdditionalTaskInput = z.infer<typeof updateAdditionalTaskInputSchema>;

// JTM Assignment schema
export const jtmAssignmentSchema = z.object({
  id: z.number(),
  academic_year_id: z.number(),
  class_id: z.number(),
  subject_id: z.number(),
  teacher_id: z.number(),
  time_allocation: z.number().int(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type JtmAssignment = z.infer<typeof jtmAssignmentSchema>;

export const createJtmAssignmentInputSchema = z.object({
  academic_year_id: z.number(),
  class_id: z.number(),
  subject_id: z.number(),
  teacher_id: z.number(),
  time_allocation: z.number().int().positive()
});

export type CreateJtmAssignmentInput = z.infer<typeof createJtmAssignmentInputSchema>;

export const updateJtmAssignmentInputSchema = z.object({
  id: z.number(),
  academic_year_id: z.number().optional(),
  class_id: z.number().optional(),
  subject_id: z.number().optional(),
  teacher_id: z.number().optional(),
  time_allocation: z.number().int().positive().optional()
});

export type UpdateJtmAssignmentInput = z.infer<typeof updateJtmAssignmentInputSchema>;

// Additional Task Assignment schema
export const additionalTaskAssignmentSchema = z.object({
  id: z.number(),
  additional_task_id: z.number(),
  teacher_id: z.number(),
  academic_year_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type AdditionalTaskAssignment = z.infer<typeof additionalTaskAssignmentSchema>;

export const createAdditionalTaskAssignmentInputSchema = z.object({
  additional_task_id: z.number(),
  teacher_id: z.number(),
  academic_year_id: z.number()
});

export type CreateAdditionalTaskAssignmentInput = z.infer<typeof createAdditionalTaskAssignmentInputSchema>;

export const updateAdditionalTaskAssignmentInputSchema = z.object({
  id: z.number(),
  additional_task_id: z.number().optional(),
  teacher_id: z.number().optional(),
  academic_year_id: z.number().optional()
});

export type UpdateAdditionalTaskAssignmentInput = z.infer<typeof updateAdditionalTaskAssignmentInputSchema>;

// Schedule Template schema
export const scheduleTemplateSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type ScheduleTemplate = z.infer<typeof scheduleTemplateSchema>;

export const createScheduleTemplateInputSchema = z.object({
  name: z.string(),
  description: z.string().nullable().optional()
});

export type CreateScheduleTemplateInput = z.infer<typeof createScheduleTemplateInputSchema>;

export const updateScheduleTemplateInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  description: z.string().nullable().optional()
});

export type UpdateScheduleTemplateInput = z.infer<typeof updateScheduleTemplateInputSchema>;

// Time Slot schema
export const slotTypeEnum = z.enum(['belajar', 'sholat_dhuha', 'istirahat', 'shalat_dzuhur', 'halaqoh_quran', 'program_pembiasaan', 'upacara']);

export const timeSlotSchema = z.object({
  id: z.number(),
  template_id: z.number(),
  day: z.string(),
  period: z.number().int(),
  start_time: z.string(),
  end_time: z.string(),
  duration: z.number().int(),
  slot_type: slotTypeEnum,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type TimeSlot = z.infer<typeof timeSlotSchema>;

export const createTimeSlotInputSchema = z.object({
  template_id: z.number(),
  day: z.string(),
  period: z.number().int().positive(),
  start_time: z.string(),
  end_time: z.string(),
  duration: z.number().int().positive(),
  slot_type: slotTypeEnum
});

export type CreateTimeSlotInput = z.infer<typeof createTimeSlotInputSchema>;

export const updateTimeSlotInputSchema = z.object({
  id: z.number(),
  template_id: z.number().optional(),
  day: z.string().optional(),
  period: z.number().int().positive().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  duration: z.number().int().positive().optional(),
  slot_type: slotTypeEnum.optional()
});

export type UpdateTimeSlotInput = z.infer<typeof updateTimeSlotInputSchema>;

// Schedule schema
export const scheduleSchema = z.object({
  id: z.number(),
  class_id: z.number(),
  subject_id: z.number().nullable(),
  teacher_id: z.number().nullable(),
  time_slot_id: z.number(),
  academic_year_id: z.number(),
  is_manual: z.boolean(),
  is_locked: z.boolean(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Schedule = z.infer<typeof scheduleSchema>;

export const createScheduleInputSchema = z.object({
  class_id: z.number(),
  subject_id: z.number().nullable().optional(),
  teacher_id: z.number().nullable().optional(),
  time_slot_id: z.number(),
  academic_year_id: z.number(),
  is_manual: z.boolean().default(false),
  is_locked: z.boolean().default(false)
});

export type CreateScheduleInput = z.infer<typeof createScheduleInputSchema>;

export const updateScheduleInputSchema = z.object({
  id: z.number(),
  class_id: z.number().optional(),
  subject_id: z.number().nullable().optional(),
  teacher_id: z.number().nullable().optional(),
  time_slot_id: z.number().optional(),
  academic_year_id: z.number().optional(),
  is_manual: z.boolean().optional(),
  is_locked: z.boolean().optional()
});

export type UpdateScheduleInput = z.infer<typeof updateScheduleInputSchema>;

// SK Template schema
export const skTemplateSchema = z.object({
  id: z.number(),
  name: z.string(),
  content: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type SkTemplate = z.infer<typeof skTemplateSchema>;

export const createSkTemplateInputSchema = z.object({
  name: z.string(),
  content: z.string()
});

export type CreateSkTemplateInput = z.infer<typeof createSkTemplateInputSchema>;

export const updateSkTemplateInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  content: z.string().optional()
});

export type UpdateSkTemplateInput = z.infer<typeof updateSkTemplateInputSchema>;

// Teacher Task Summary schema (calculated data)
export const teacherTaskSummarySchema = z.object({
  teacher_id: z.number(),
  teacher_name: z.string(),
  total_jp: z.number().int(),
  status: z.enum(['KURANG', 'LAYAK', 'LEBIH']),
  jtm_assignments: z.array(z.object({
    subject_name: z.string(),
    class_name: z.string(),
    time_allocation: z.number().int()
  })),
  additional_tasks: z.array(z.object({
    task_name: z.string(),
    equivalent: z.number().int()
  }))
});

export type TeacherTaskSummary = z.infer<typeof teacherTaskSummarySchema>;

// Generate Schedule input schema
export const generateScheduleInputSchema = z.object({
  class_id: z.number(),
  template_id: z.number(),
  academic_year_id: z.number()
});

export type GenerateScheduleInput = z.infer<typeof generateScheduleInputSchema>;

// Generate SK Document input schema
export const generateSkDocumentInputSchema = z.object({
  template_id: z.number(),
  school_id: z.number(),
  academic_year_id: z.number()
});

export type GenerateSkDocumentInput = z.infer<typeof generateSkDocumentInputSchema>;

// API response schemas
export const apiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  message: z.string().optional()
});

export type ApiResponse = z.infer<typeof apiResponseSchema>;