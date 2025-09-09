import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { timeSlotsTable, scheduleTemplatesTable } from '../db/schema';
import { type CreateTimeSlotInput, type UpdateTimeSlotInput } from '../schema';
import { 
  getTimeSlots, 
  getAllTimeSlots, 
  createTimeSlot, 
  updateTimeSlot, 
  deleteTimeSlot, 
  createBulkTimeSlots 
} from '../handlers/time_slots';
import { eq } from 'drizzle-orm';

// Test data
const testTemplate = {
  name: 'Test Template',
  description: 'A test schedule template'
};

const testTimeSlotInput: CreateTimeSlotInput = {
  template_id: 1,
  day: 'Senin',
  period: 1,
  start_time: '07:00',
  end_time: '07:45',
  duration: 45,
  slot_type: 'belajar'
};

const testUpdateInput: UpdateTimeSlotInput = {
  id: 1,
  day: 'Selasa',
  period: 2,
  start_time: '07:45',
  end_time: '08:30',
  duration: 45,
  slot_type: 'istirahat'
};

describe('TimeSlots Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createTimeSlot', () => {
    it('should create a time slot with valid template', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const input = { ...testTimeSlotInput, template_id: templateResult[0].id };
      const result = await createTimeSlot(input);

      expect(result.template_id).toEqual(templateResult[0].id);
      expect(result.day).toEqual('Senin');
      expect(result.period).toEqual(1);
      expect(result.start_time).toEqual('07:00');
      expect(result.end_time).toEqual('07:45');
      expect(result.duration).toEqual(45);
      expect(result.slot_type).toEqual('belajar');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save time slot to database', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const input = { ...testTimeSlotInput, template_id: templateResult[0].id };
      const result = await createTimeSlot(input);

      const saved = await db.select()
        .from(timeSlotsTable)
        .where(eq(timeSlotsTable.id, result.id))
        .execute();

      expect(saved).toHaveLength(1);
      expect(saved[0].day).toEqual('Senin');
      expect(saved[0].period).toEqual(1);
      expect(saved[0].slot_type).toEqual('belajar');
    });

    it('should throw error when template does not exist', async () => {
      const input = { ...testTimeSlotInput, template_id: 999 };

      await expect(createTimeSlot(input)).rejects.toThrow(/template.*not found/i);
    });

    it('should create time slot with different slot types', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const slotTypes: Array<'belajar' | 'sholat_dhuha' | 'istirahat' | 'shalat_dzuhur' | 'halaqoh_quran' | 'program_pembiasaan' | 'upacara'> = ['belajar', 'sholat_dhuha', 'istirahat', 'shalat_dzuhur', 'halaqoh_quran', 'program_pembiasaan', 'upacara'];
      
      for (const slotType of slotTypes) {
        const input = { 
          ...testTimeSlotInput, 
          template_id: templateResult[0].id,
          slot_type: slotType,
          period: slotTypes.indexOf(slotType) + 1
        };
        const result = await createTimeSlot(input);
        expect(result.slot_type).toEqual(slotType);
      }
    });
  });

  describe('getTimeSlots', () => {
    it('should return time slots for specific template', async () => {
      // Create prerequisite template and time slots
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const template2Result = await db.insert(scheduleTemplatesTable)
        .values({ ...testTemplate, name: 'Template 2' })
        .returning()
        .execute();

      // Create time slots for first template
      await db.insert(timeSlotsTable)
        .values([
          { ...testTimeSlotInput, template_id: templateResult[0].id, period: 1 },
          { ...testTimeSlotInput, template_id: templateResult[0].id, period: 2 }
        ])
        .execute();

      // Create time slot for second template
      await db.insert(timeSlotsTable)
        .values({ ...testTimeSlotInput, template_id: template2Result[0].id, period: 1 })
        .execute();

      const results = await getTimeSlots(templateResult[0].id);

      expect(results).toHaveLength(2);
      results.forEach(slot => {
        expect(slot.template_id).toEqual(templateResult[0].id);
        expect(slot.day).toEqual('Senin');
        expect(slot.slot_type).toEqual('belajar');
      });
    });

    it('should return empty array when template has no time slots', async () => {
      // Create template but no time slots
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const results = await getTimeSlots(templateResult[0].id);

      expect(results).toHaveLength(0);
    });

    it('should throw error when template does not exist', async () => {
      await expect(getTimeSlots(999)).rejects.toThrow(/template.*not found/i);
    });
  });

  describe('getAllTimeSlots', () => {
    it('should return all time slots from database', async () => {
      // Create multiple templates and time slots
      const template1 = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const template2 = await db.insert(scheduleTemplatesTable)
        .values({ ...testTemplate, name: 'Template 2' })
        .returning()
        .execute();

      await db.insert(timeSlotsTable)
        .values([
          { ...testTimeSlotInput, template_id: template1[0].id, period: 1 },
          { ...testTimeSlotInput, template_id: template1[0].id, period: 2 },
          { ...testTimeSlotInput, template_id: template2[0].id, period: 1 }
        ])
        .execute();

      const results = await getAllTimeSlots();

      expect(results).toHaveLength(3);
      expect(results.some(slot => slot.template_id === template1[0].id)).toBe(true);
      expect(results.some(slot => slot.template_id === template2[0].id)).toBe(true);
    });

    it('should return empty array when no time slots exist', async () => {
      const results = await getAllTimeSlots();
      expect(results).toHaveLength(0);
    });
  });

  describe('updateTimeSlot', () => {
    it('should update existing time slot', async () => {
      // Create prerequisite template and time slot
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const slotResult = await db.insert(timeSlotsTable)
        .values({ ...testTimeSlotInput, template_id: templateResult[0].id })
        .returning()
        .execute();

      const updateData = {
        ...testUpdateInput,
        id: slotResult[0].id,
        template_id: templateResult[0].id
      };

      const result = await updateTimeSlot(updateData);

      expect(result.id).toEqual(slotResult[0].id);
      expect(result.day).toEqual('Selasa');
      expect(result.period).toEqual(2);
      expect(result.start_time).toEqual('07:45');
      expect(result.end_time).toEqual('08:30');
      expect(result.slot_type).toEqual('istirahat');
    });

    it('should update only provided fields', async () => {
      // Create prerequisite template and time slot
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const slotResult = await db.insert(timeSlotsTable)
        .values({ ...testTimeSlotInput, template_id: templateResult[0].id })
        .returning()
        .execute();

      // Update only day and period
      const partialUpdate = {
        id: slotResult[0].id,
        day: 'Rabu',
        period: 3
      };

      const result = await updateTimeSlot(partialUpdate);

      expect(result.day).toEqual('Rabu');
      expect(result.period).toEqual(3);
      expect(result.start_time).toEqual('07:00'); // Should remain unchanged
      expect(result.slot_type).toEqual('belajar'); // Should remain unchanged
    });

    it('should throw error when time slot does not exist', async () => {
      const updateData = { ...testUpdateInput, id: 999 };

      await expect(updateTimeSlot(updateData)).rejects.toThrow(/time slot.*not found/i);
    });

    it('should throw error when updating to non-existent template', async () => {
      // Create prerequisite template and time slot
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const slotResult = await db.insert(timeSlotsTable)
        .values({ ...testTimeSlotInput, template_id: templateResult[0].id })
        .returning()
        .execute();

      const updateData = {
        id: slotResult[0].id,
        template_id: 999
      };

      await expect(updateTimeSlot(updateData)).rejects.toThrow(/template.*not found/i);
    });
  });

  describe('deleteTimeSlot', () => {
    it('should delete existing time slot', async () => {
      // Create prerequisite template and time slot
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const slotResult = await db.insert(timeSlotsTable)
        .values({ ...testTimeSlotInput, template_id: templateResult[0].id })
        .returning()
        .execute();

      const result = await deleteTimeSlot(slotResult[0].id);

      expect(result.success).toBe(true);
      expect(result.message).toMatch(/deleted successfully/i);

      // Verify deletion
      const remaining = await db.select()
        .from(timeSlotsTable)
        .where(eq(timeSlotsTable.id, slotResult[0].id))
        .execute();

      expect(remaining).toHaveLength(0);
    });

    it('should throw error when time slot does not exist', async () => {
      await expect(deleteTimeSlot(999)).rejects.toThrow(/time slot.*not found/i);
    });
  });

  describe('createBulkTimeSlots', () => {
    it('should create multiple time slots for template', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const bulkSlots = [
        {
          day: 'Senin',
          period: 1,
          start_time: '07:00',
          end_time: '07:45',
          duration: 45,
          slot_type: 'belajar' as const
        },
        {
          day: 'Senin',
          period: 2,
          start_time: '07:45',
          end_time: '08:30',
          duration: 45,
          slot_type: 'istirahat' as const
        },
        {
          day: 'Selasa',
          period: 1,
          start_time: '07:00',
          end_time: '07:45',
          duration: 45,
          slot_type: 'sholat_dhuha' as const
        }
      ];

      const results = await createBulkTimeSlots(templateResult[0].id, bulkSlots);

      expect(results).toHaveLength(3);
      results.forEach((slot, index) => {
        expect(slot.template_id).toEqual(templateResult[0].id);
        expect(slot.day).toEqual(bulkSlots[index].day);
        expect(slot.period).toEqual(bulkSlots[index].period);
        expect(slot.slot_type).toEqual(bulkSlots[index].slot_type);
        expect(slot.id).toBeDefined();
      });
    });

    it('should return empty array when no slots provided', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const results = await createBulkTimeSlots(templateResult[0].id, []);

      expect(results).toHaveLength(0);
    });

    it('should throw error when template does not exist', async () => {
      const bulkSlots = [{
        day: 'Senin',
        period: 1,
        start_time: '07:00',
        end_time: '07:45',
        duration: 45,
        slot_type: 'belajar' as const
      }];

      await expect(createBulkTimeSlots(999, bulkSlots)).rejects.toThrow(/template.*not found/i);
    });

    it('should handle mixed slot types in bulk creation', async () => {
      // Create prerequisite template
      const templateResult = await db.insert(scheduleTemplatesTable)
        .values(testTemplate)
        .returning()
        .execute();

      const mixedSlots = [
        { day: 'Senin', period: 1, start_time: '07:00', end_time: '07:45', duration: 45, slot_type: 'belajar' as const },
        { day: 'Senin', period: 2, start_time: '07:45', end_time: '08:00', duration: 15, slot_type: 'istirahat' as const },
        { day: 'Senin', period: 3, start_time: '08:00', end_time: '08:20', duration: 20, slot_type: 'sholat_dhuha' as const },
        { day: 'Senin', period: 4, start_time: '08:20', end_time: '09:05', duration: 45, slot_type: 'belajar' as const }
      ];

      const results = await createBulkTimeSlots(templateResult[0].id, mixedSlots);

      expect(results).toHaveLength(4);
      expect(results[0].slot_type).toEqual('belajar');
      expect(results[1].slot_type).toEqual('istirahat');
      expect(results[2].slot_type).toEqual('sholat_dhuha');
      expect(results[3].slot_type).toEqual('belajar');
    });
  });
});