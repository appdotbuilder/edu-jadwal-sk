import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  schedulesTable, 
  classesTable, 
  subjectsTable, 
  teachersTable, 
  academicYearsTable,
  jtmAssignmentsTable,
  scheduleTemplatesTable,
  timeSlotsTable
} from '../db/schema';
import { 
  getSchedules, 
  getAllSchedules,
  generateSchedule,
  addManualSchedule,
  updateSchedule,
  deleteSchedule,
  toggleScheduleLock,
  validateScheduleConflicts
} from '../handlers/schedules';
import { 
  type CreateScheduleInput, 
  type UpdateScheduleInput, 
  type GenerateScheduleInput 
} from '../schema';

describe('Schedule Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper function to create test data
  const createTestData = async () => {
    // Create academic year
    const [academicYear] = await db.insert(academicYearsTable)
      .values({
        year: '2024/2025',
        semester: 1,
        curriculum: 'K13',
        total_time_allocation: 40
      })
      .returning()
      .execute();

    // Create class
    const [testClass] = await db.insert(classesTable)
      .values({
        level: 7,
        group: 'A',
        name: '7A'
      })
      .returning()
      .execute();

    // Create subject
    const [subject] = await db.insert(subjectsTable)
      .values({
        code: 'MTK',
        name: 'Matematika',
        time_allocation: 4
      })
      .returning()
      .execute();

    // Create teacher
    const [teacher] = await db.insert(teachersTable)
      .values({
        name: 'John Doe',
        nip_nuptk: '123456789',
        start_date: '2024-01-01',
        education: 'S1 Matematika'
      })
      .returning()
      .execute();

    // Create schedule template
    const [template] = await db.insert(scheduleTemplatesTable)
      .values({
        name: 'Standard Template',
        description: 'Standard school schedule template'
      })
      .returning()
      .execute();

    // Create time slots
    const [timeSlot1] = await db.insert(timeSlotsTable)
      .values({
        template_id: template.id,
        day: 'Senin',
        period: 1,
        start_time: '07:00',
        end_time: '07:40',
        duration: 40,
        slot_type: 'belajar'
      })
      .returning()
      .execute();

    const [timeSlot2] = await db.insert(timeSlotsTable)
      .values({
        template_id: template.id,
        day: 'Senin',
        period: 2,
        start_time: '07:40',
        end_time: '08:20',
        duration: 40,
        slot_type: 'belajar'
      })
      .returning()
      .execute();

    // Create JTM assignment
    await db.insert(jtmAssignmentsTable)
      .values({
        academic_year_id: academicYear.id,
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_allocation: 2
      })
      .execute();

    return {
      academicYear,
      testClass,
      subject,
      teacher,
      template,
      timeSlot1,
      timeSlot2
    };
  };

  describe('getSchedules', () => {
    it('should get schedules for a specific class', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create a schedule
      await db.insert(schedulesTable)
        .values({
          class_id: testClass.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_slot_id: timeSlot1.id,
          academic_year_id: academicYear.id,
          is_manual: false,
          is_locked: false
        })
        .execute();

      const result = await getSchedules(testClass.id);

      expect(result).toHaveLength(1);
      expect(result[0].class_id).toEqual(testClass.id);
      expect(result[0].subject_id).toEqual(subject.id);
      expect(result[0].teacher_id).toEqual(teacher.id);
    });

    it('should filter schedules by academic year', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create another academic year
      const [otherAcademicYear] = await db.insert(academicYearsTable)
        .values({
          year: '2025/2026',
          semester: 1,
          curriculum: 'K13',
          total_time_allocation: 40
        })
        .returning()
        .execute();

      // Create schedules for both academic years
      await db.insert(schedulesTable)
        .values({
          class_id: testClass.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_slot_id: timeSlot1.id,
          academic_year_id: academicYear.id,
          is_manual: false,
          is_locked: false
        })
        .execute();

      await db.insert(schedulesTable)
        .values({
          class_id: testClass.id,
          subject_id: subject.id,
          teacher_id: teacher.id,
          time_slot_id: timeSlot1.id,
          academic_year_id: otherAcademicYear.id,
          is_manual: false,
          is_locked: false
        })
        .execute();

      const result = await getSchedules(testClass.id, academicYear.id);

      expect(result).toHaveLength(1);
      expect(result[0].academic_year_id).toEqual(academicYear.id);
    });
  });

  describe('getAllSchedules', () => {
    it('should get all schedules from database', async () => {
      const { testClass, subject, teacher, timeSlot1, timeSlot2, academicYear } = await createTestData();

      // Create multiple schedules
      await db.insert(schedulesTable)
        .values([
          {
            class_id: testClass.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_slot_id: timeSlot1.id,
            academic_year_id: academicYear.id,
            is_manual: false,
            is_locked: false
          },
          {
            class_id: testClass.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
            time_slot_id: timeSlot2.id,
            academic_year_id: academicYear.id,
            is_manual: true,
            is_locked: true
          }
        ])
        .execute();

      const result = await getAllSchedules();

      expect(result).toHaveLength(2);
      expect(result.some(s => s.is_manual === true)).toBe(true);
      expect(result.some(s => s.is_locked === true)).toBe(true);
    });
  });

  describe('generateSchedule', () => {
    it('should generate schedule based on JTM assignments', async () => {
      const { testClass, template, academicYear } = await createTestData();

      const input: GenerateScheduleInput = {
        class_id: testClass.id,
        template_id: template.id,
        academic_year_id: academicYear.id
      };

      const result = await generateSchedule(input);

      expect(result.success).toBe(true);
      expect(result.schedulesCreated).toBeGreaterThan(0);
      expect(result.message).toContain('Schedule generated successfully');

      // Verify schedules were created
      const createdSchedules = await getSchedules(testClass.id, academicYear.id);
      expect(createdSchedules).toHaveLength(result.schedulesCreated);
    });

    it('should handle no JTM assignments', async () => {
      const { template, academicYear } = await createTestData();

      // Create a class without JTM assignments
      const [emptyClass] = await db.insert(classesTable)
        .values({
          level: 8,
          group: 'B',
          name: '8B'
        })
        .returning()
        .execute();

      const input: GenerateScheduleInput = {
        class_id: emptyClass.id,
        template_id: template.id,
        academic_year_id: academicYear.id
      };

      const result = await generateSchedule(input);

      expect(result.success).toBe(false);
      expect(result.message).toContain('No JTM assignments found');
      expect(result.schedulesCreated).toBe(0);
    });

    it('should preserve locked schedules during generation', async () => {
      const { testClass, subject, teacher, timeSlot1, template, academicYear } = await createTestData();

      // Create a locked manual schedule
      const lockedSchedule = await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: true
      });

      const input: GenerateScheduleInput = {
        class_id: testClass.id,
        template_id: template.id,
        academic_year_id: academicYear.id
      };

      await generateSchedule(input);

      // Verify locked schedule still exists
      const schedules = await getSchedules(testClass.id, academicYear.id);
      const preservedSchedule = schedules.find(s => s.id === lockedSchedule.id);
      
      expect(preservedSchedule).toBeDefined();
      expect(preservedSchedule?.is_locked).toBe(true);
    });
  });

  describe('addManualSchedule', () => {
    it('should create a manual schedule entry', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      const input: CreateScheduleInput = {
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      };

      const result = await addManualSchedule(input);

      expect(result.class_id).toEqual(testClass.id);
      expect(result.subject_id).toEqual(subject.id);
      expect(result.teacher_id).toEqual(teacher.id);
      expect(result.time_slot_id).toEqual(timeSlot1.id);
      expect(result.is_manual).toBe(true);
      expect(result.is_locked).toBe(false);
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
    });

    it('should handle optional fields', async () => {
      const { testClass, timeSlot1, academicYear } = await createTestData();

      const input: CreateScheduleInput = {
        class_id: testClass.id,
        subject_id: null,
        teacher_id: null,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      };

      const result = await addManualSchedule(input);

      expect(result.subject_id).toBeNull();
      expect(result.teacher_id).toBeNull();
      expect(result.is_manual).toBe(true); // Default value
    });
  });

  describe('updateSchedule', () => {
    it('should update an existing schedule', async () => {
      const { testClass, subject, teacher, timeSlot1, timeSlot2, academicYear } = await createTestData();

      // Create initial schedule
      const schedule = await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const updateInput: UpdateScheduleInput = {
        id: schedule.id,
        time_slot_id: timeSlot2.id,
        is_locked: true
      };

      const result = await updateSchedule(updateInput);

      expect(result.id).toEqual(schedule.id);
      expect(result.time_slot_id).toEqual(timeSlot2.id);
      expect(result.is_locked).toBe(true);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should throw error for non-existent schedule', async () => {
      const updateInput: UpdateScheduleInput = {
        id: 999,
        is_locked: true
      };

      await expect(updateSchedule(updateInput)).rejects.toThrow(/not found/i);
    });
  });

  describe('deleteSchedule', () => {
    it('should delete an existing schedule', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create schedule
      const schedule = await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const result = await deleteSchedule(schedule.id);

      expect(result.success).toBe(true);
      expect(result.message).toContain('deleted successfully');

      // Verify schedule is deleted
      const schedules = await getSchedules(testClass.id);
      expect(schedules.find(s => s.id === schedule.id)).toBeUndefined();
    });

    it('should handle non-existent schedule deletion', async () => {
      const result = await deleteSchedule(999);

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
    });
  });

  describe('toggleScheduleLock', () => {
    it('should lock a schedule', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create unlocked schedule
      const schedule = await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const result = await toggleScheduleLock(schedule.id, true);

      expect(result.id).toEqual(schedule.id);
      expect(result.is_locked).toBe(true);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should unlock a schedule', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create locked schedule
      const schedule = await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: true
      });

      const result = await toggleScheduleLock(schedule.id, false);

      expect(result.is_locked).toBe(false);
    });

    it('should throw error for non-existent schedule', async () => {
      await expect(toggleScheduleLock(999, true)).rejects.toThrow(/not found/i);
    });
  });

  describe('validateScheduleConflicts', () => {
    it('should detect teacher conflicts', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create another class
      const [anotherClass] = await db.insert(classesTable)
        .values({
          level: 8,
          group: 'A',
          name: '8A'
        })
        .returning()
        .execute();

      // Create conflicting schedules (same teacher, same time slot)
      await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      await addManualSchedule({
        class_id: anotherClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const result = await validateScheduleConflicts(academicYear.id, teacher.id);

      expect(result.hasConflicts).toBe(true);
      expect(result.conflicts).toHaveLength(1);
      expect(result.conflicts[0].conflictType).toBe('teacher_conflict');
      expect(result.conflicts[0].timeSlotId).toBe(timeSlot1.id);
      expect(result.conflicts[0].scheduleIds).toHaveLength(2);
    });

    it('should detect class conflicts', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      // Create another teacher
      const [anotherTeacher] = await db.insert(teachersTable)
        .values({
          name: 'Jane Smith',
          nip_nuptk: '987654321',
          start_date: '2024-01-01',
          education: 'S1 Bahasa Indonesia'
        })
        .returning()
        .execute();

      // Create conflicting schedules (same class, same time slot)
      await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: anotherTeacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const result = await validateScheduleConflicts(academicYear.id, undefined, testClass.id);

      expect(result.hasConflicts).toBe(true);
      expect(result.conflicts).toHaveLength(1);
      expect(result.conflicts[0].conflictType).toBe('class_conflict');
      expect(result.conflicts[0].timeSlotId).toBe(timeSlot1.id);
      expect(result.conflicts[0].scheduleIds).toHaveLength(2);
    });

    it('should return no conflicts for valid schedules', async () => {
      const { testClass, subject, teacher, timeSlot1, academicYear } = await createTestData();

      await addManualSchedule({
        class_id: testClass.id,
        subject_id: subject.id,
        teacher_id: teacher.id,
        time_slot_id: timeSlot1.id,
        academic_year_id: academicYear.id,
        is_manual: true,
        is_locked: false
      });

      const result = await validateScheduleConflicts(academicYear.id, teacher.id);

      expect(result.hasConflicts).toBe(false);
      expect(result.conflicts).toHaveLength(0);
    });
  });
});