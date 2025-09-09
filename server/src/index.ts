import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import all schema types
import {
  createSchoolInputSchema,
  updateSchoolInputSchema,
  createTeacherInputSchema,
  updateTeacherInputSchema,
  createSubjectInputSchema,
  updateSubjectInputSchema,
  createClassInputSchema,
  updateClassInputSchema,
  createAcademicYearInputSchema,
  updateAcademicYearInputSchema,
  createAdditionalTaskInputSchema,
  updateAdditionalTaskInputSchema,
  createJtmAssignmentInputSchema,
  updateJtmAssignmentInputSchema,
  createAdditionalTaskAssignmentInputSchema,
  updateAdditionalTaskAssignmentInputSchema,
  createScheduleTemplateInputSchema,
  updateScheduleTemplateInputSchema,
  createTimeSlotInputSchema,
  updateTimeSlotInputSchema,
  createScheduleInputSchema,
  updateScheduleInputSchema,
  createSkTemplateInputSchema,
  updateSkTemplateInputSchema,
  generateScheduleInputSchema,
  generateSkDocumentInputSchema
} from './schema';

// Import all handlers
import { initializeDatabase } from './handlers/initialize_database';
import { getSchools, createSchool, updateSchool, deleteSchool } from './handlers/schools';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher } from './handlers/teachers';
import { getSubjects, createSubject, updateSubject, deleteSubject } from './handlers/subjects';
import { getClasses, createClass, updateClass, deleteClass } from './handlers/classes';
import { getAcademicYears, createAcademicYear, updateAcademicYear, deleteAcademicYear } from './handlers/academic_years';
import { getAdditionalTasks, createAdditionalTask, updateAdditionalTask, deleteAdditionalTask } from './handlers/additional_tasks';
import { 
  getJtmAssignments, 
  getJtmAssignmentsByClass,
  createJtmAssignment, 
  updateJtmAssignment, 
  deleteJtmAssignment 
} from './handlers/jtm_assignments';
import { 
  getAdditionalTaskAssignments,
  getAdditionalTaskAssignmentsByTeacher,
  createAdditionalTaskAssignment, 
  updateAdditionalTaskAssignment, 
  deleteAdditionalTaskAssignment 
} from './handlers/additional_task_assignments';
import { 
  getTeacherTaskSummary,
  getTeacherTaskSummaryById,
  getTeacherWorkloadStats
} from './handlers/teacher_task_summary';
import { getScheduleTemplates, createScheduleTemplate, updateScheduleTemplate, deleteScheduleTemplate } from './handlers/schedule_templates';
import { 
  getTimeSlots, 
  getAllTimeSlots,
  createTimeSlot, 
  updateTimeSlot, 
  deleteTimeSlot,
  createBulkTimeSlots
} from './handlers/time_slots';
import { 
  getSchedules,
  getAllSchedules,
  generateSchedule,
  addManualSchedule,
  updateSchedule,
  deleteSchedule,
  toggleScheduleLock,
  validateScheduleConflicts
} from './handlers/schedules';
import { 
  getSKTemplates, 
  createSKTemplate, 
  updateSKTemplate, 
  deleteSKTemplate,
  generateSKDocument,
  previewSKDocument
} from './handlers/sk_templates';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  // Health check
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Database initialization
  initializeDatabase: publicProcedure
    .mutation(() => initializeDatabase()),

  // Schools
  getSchools: publicProcedure
    .query(() => getSchools()),
  createSchool: publicProcedure
    .input(createSchoolInputSchema)
    .mutation(({ input }) => createSchool(input)),
  updateSchool: publicProcedure
    .input(updateSchoolInputSchema)
    .mutation(({ input }) => updateSchool(input)),
  deleteSchool: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSchool(input.id)),

  // Teachers
  getTeachers: publicProcedure
    .query(() => getTeachers()),
  createTeacher: publicProcedure
    .input(createTeacherInputSchema)
    .mutation(({ input }) => createTeacher(input)),
  updateTeacher: publicProcedure
    .input(updateTeacherInputSchema)
    .mutation(({ input }) => updateTeacher(input)),
  deleteTeacher: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteTeacher(input.id)),

  // Subjects
  getSubjects: publicProcedure
    .query(() => getSubjects()),
  createSubject: publicProcedure
    .input(createSubjectInputSchema)
    .mutation(({ input }) => createSubject(input)),
  updateSubject: publicProcedure
    .input(updateSubjectInputSchema)
    .mutation(({ input }) => updateSubject(input)),
  deleteSubject: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSubject(input.id)),

  // Classes
  getClasses: publicProcedure
    .query(() => getClasses()),
  createClass: publicProcedure
    .input(createClassInputSchema)
    .mutation(({ input }) => createClass(input)),
  updateClass: publicProcedure
    .input(updateClassInputSchema)
    .mutation(({ input }) => updateClass(input)),
  deleteClass: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteClass(input.id)),

  // Academic Years
  getAcademicYears: publicProcedure
    .query(() => getAcademicYears()),
  createAcademicYear: publicProcedure
    .input(createAcademicYearInputSchema)
    .mutation(({ input }) => createAcademicYear(input)),
  updateAcademicYear: publicProcedure
    .input(updateAcademicYearInputSchema)
    .mutation(({ input }) => updateAcademicYear(input)),
  deleteAcademicYear: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteAcademicYear(input.id)),

  // Additional Tasks
  getAdditionalTasks: publicProcedure
    .query(() => getAdditionalTasks()),
  createAdditionalTask: publicProcedure
    .input(createAdditionalTaskInputSchema)
    .mutation(({ input }) => createAdditionalTask(input)),
  updateAdditionalTask: publicProcedure
    .input(updateAdditionalTaskInputSchema)
    .mutation(({ input }) => updateAdditionalTask(input)),
  deleteAdditionalTask: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteAdditionalTask(input.id)),

  // JTM Assignments (previously Time Allocations)
  getJtmAssignments: publicProcedure
    .query(() => getJtmAssignments()),
  getJtmAssignmentsByClass: publicProcedure
    .input(z.object({ classId: z.number(), academicYearId: z.number() }))
    .query(({ input }) => getJtmAssignmentsByClass(input.classId, input.academicYearId)),
  createJtmAssignment: publicProcedure
    .input(createJtmAssignmentInputSchema)
    .mutation(({ input }) => createJtmAssignment(input)),
  updateJtmAssignment: publicProcedure
    .input(updateJtmAssignmentInputSchema)
    .mutation(({ input }) => updateJtmAssignment(input)),
  deleteJtmAssignment: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteJtmAssignment(input.id)),

  // Additional Task Assignments (previously Assignments)
  getAdditionalTaskAssignments: publicProcedure
    .query(() => getAdditionalTaskAssignments()),
  getAdditionalTaskAssignmentsByTeacher: publicProcedure
    .input(z.object({ teacherId: z.number(), academicYearId: z.number() }))
    .query(({ input }) => getAdditionalTaskAssignmentsByTeacher(input.teacherId, input.academicYearId)),
  createAdditionalTaskAssignment: publicProcedure
    .input(createAdditionalTaskAssignmentInputSchema)
    .mutation(({ input }) => createAdditionalTaskAssignment(input)),
  updateAdditionalTaskAssignment: publicProcedure
    .input(updateAdditionalTaskAssignmentInputSchema)
    .mutation(({ input }) => updateAdditionalTaskAssignment(input)),
  deleteAdditionalTaskAssignment: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteAdditionalTaskAssignment(input.id)),

  // Teacher Task Summary (Rincian Tugas)
  getTeacherTaskSummary: publicProcedure
    .input(z.object({ academicYearId: z.number() }))
    .query(({ input }) => getTeacherTaskSummary(input.academicYearId)),
  getTeacherTaskSummaryById: publicProcedure
    .input(z.object({ teacherId: z.number(), academicYearId: z.number() }))
    .query(({ input }) => getTeacherTaskSummaryById(input.teacherId, input.academicYearId)),
  getTeacherWorkloadStats: publicProcedure
    .input(z.object({ academicYearId: z.number() }))
    .query(({ input }) => getTeacherWorkloadStats(input.academicYearId)),

  // Schedule Templates
  getScheduleTemplates: publicProcedure
    .query(() => getScheduleTemplates()),
  createScheduleTemplate: publicProcedure
    .input(createScheduleTemplateInputSchema)
    .mutation(({ input }) => createScheduleTemplate(input)),
  updateScheduleTemplate: publicProcedure
    .input(updateScheduleTemplateInputSchema)
    .mutation(({ input }) => updateScheduleTemplate(input)),
  deleteScheduleTemplate: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteScheduleTemplate(input.id)),

  // Time Slots
  getTimeSlots: publicProcedure
    .input(z.object({ templateId: z.number() }))
    .query(({ input }) => getTimeSlots(input.templateId)),
  getAllTimeSlots: publicProcedure
    .query(() => getAllTimeSlots()),
  createTimeSlot: publicProcedure
    .input(createTimeSlotInputSchema)
    .mutation(({ input }) => createTimeSlot(input)),
  updateTimeSlot: publicProcedure
    .input(updateTimeSlotInputSchema)
    .mutation(({ input }) => updateTimeSlot(input)),
  deleteTimeSlot: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteTimeSlot(input.id)),
  createBulkTimeSlots: publicProcedure
    .input(z.object({ 
      templateId: z.number(), 
      slots: z.array(createTimeSlotInputSchema.omit({ template_id: true }))
    }))
    .mutation(({ input }) => createBulkTimeSlots(input.templateId, input.slots)),

  // Schedules
  getSchedules: publicProcedure
    .input(z.object({ classId: z.number(), academicYearId: z.number().optional() }))
    .query(({ input }) => getSchedules(input.classId, input.academicYearId)),
  getAllSchedules: publicProcedure
    .query(() => getAllSchedules()),
  generateSchedule: publicProcedure
    .input(generateScheduleInputSchema)
    .mutation(({ input }) => generateSchedule(input)),
  addManualSchedule: publicProcedure
    .input(createScheduleInputSchema)
    .mutation(({ input }) => addManualSchedule(input)),
  updateSchedule: publicProcedure
    .input(updateScheduleInputSchema)
    .mutation(({ input }) => updateSchedule(input)),
  deleteSchedule: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSchedule(input.id)),
  toggleScheduleLock: publicProcedure
    .input(z.object({ id: z.number(), isLocked: z.boolean() }))
    .mutation(({ input }) => toggleScheduleLock(input.id, input.isLocked)),
  validateScheduleConflicts: publicProcedure
    .input(z.object({ 
      academicYearId: z.number(), 
      teacherId: z.number().optional(), 
      classId: z.number().optional() 
    }))
    .query(({ input }) => validateScheduleConflicts(input.academicYearId, input.teacherId, input.classId)),

  // SK Templates
  getSKTemplates: publicProcedure
    .query(() => getSKTemplates()),
  createSKTemplate: publicProcedure
    .input(createSkTemplateInputSchema)
    .mutation(({ input }) => createSKTemplate(input)),
  updateSKTemplate: publicProcedure
    .input(updateSkTemplateInputSchema)
    .mutation(({ input }) => updateSKTemplate(input)),
  deleteSKTemplate: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSKTemplate(input.id)),
  generateSKDocument: publicProcedure
    .input(generateSkDocumentInputSchema)
    .mutation(({ input }) => generateSKDocument(input)),
  previewSKDocument: publicProcedure
    .input(generateSkDocumentInputSchema)
    .query(({ input }) => previewSKDocument(input))
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
  console.log(`Edu Jadwal & SK Management System API ready!`);
}

start();