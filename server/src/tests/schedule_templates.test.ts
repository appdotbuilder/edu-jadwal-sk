import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { scheduleTemplatesTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type CreateScheduleTemplateInput, type UpdateScheduleTemplateInput } from '../schema';
import { 
  getScheduleTemplates, 
  createScheduleTemplate, 
  updateScheduleTemplate, 
  deleteScheduleTemplate 
} from '../handlers/schedule_templates';

// Test data
const testTemplateInput: CreateScheduleTemplateInput = {
  name: 'Test Template',
  description: 'A template for testing purposes'
};

const testTemplateInputMinimal: CreateScheduleTemplateInput = {
  name: 'Minimal Template'
};

describe('Schedule Templates Handler', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createScheduleTemplate', () => {
    it('should create a schedule template with all fields', async () => {
      const result = await createScheduleTemplate(testTemplateInput);

      expect(result.name).toEqual('Test Template');
      expect(result.description).toEqual('A template for testing purposes');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should create a schedule template with minimal data', async () => {
      const result = await createScheduleTemplate(testTemplateInputMinimal);

      expect(result.name).toEqual('Minimal Template');
      expect(result.description).toBeNull();
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save schedule template to database', async () => {
      const result = await createScheduleTemplate(testTemplateInput);

      const templates = await db.select()
        .from(scheduleTemplatesTable)
        .where(eq(scheduleTemplatesTable.id, result.id))
        .execute();

      expect(templates).toHaveLength(1);
      expect(templates[0].name).toEqual('Test Template');
      expect(templates[0].description).toEqual('A template for testing purposes');
      expect(templates[0].created_at).toBeInstanceOf(Date);
      expect(templates[0].updated_at).toBeInstanceOf(Date);
    });
  });

  describe('getScheduleTemplates', () => {
    it('should return empty array when no templates exist', async () => {
      const result = await getScheduleTemplates();

      expect(result).toEqual([]);
    });

    it('should return all schedule templates', async () => {
      // Create test templates
      const template1 = await createScheduleTemplate({
        name: 'Template 1',
        description: 'First template'
      });
      const template2 = await createScheduleTemplate({
        name: 'Template 2',
        description: 'Second template'
      });

      const result = await getScheduleTemplates();

      expect(result).toHaveLength(2);
      expect(result.find(t => t.id === template1.id)?.name).toEqual('Template 1');
      expect(result.find(t => t.id === template2.id)?.name).toEqual('Template 2');
      
      // Verify all fields are present
      result.forEach(template => {
        expect(template.id).toBeDefined();
        expect(template.name).toBeDefined();
        expect(template.created_at).toBeInstanceOf(Date);
        expect(template.updated_at).toBeInstanceOf(Date);
      });
    });
  });

  describe('updateScheduleTemplate', () => {
    it('should update schedule template name', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        name: 'Updated Template Name'
      };

      const result = await updateScheduleTemplate(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Updated Template Name');
      expect(result.description).toEqual(testTemplateInput.description || null);
      expect(result.updated_at).toBeInstanceOf(Date);
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });

    it('should update schedule template description', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        description: 'Updated description'
      };

      const result = await updateScheduleTemplate(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual(testTemplateInput.name);
      expect(result.description).toEqual('Updated description');
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should update multiple fields', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        name: 'Updated Name',
        description: 'Updated description'
      };

      const result = await updateScheduleTemplate(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual('Updated Name');
      expect(result.description).toEqual('Updated description');
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should set description to null when provided', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        description: null
      };

      const result = await updateScheduleTemplate(updateInput);

      expect(result.id).toEqual(created.id);
      expect(result.name).toEqual(testTemplateInput.name);
      expect(result.description).toBeNull();
    });

    it('should save updated data to database', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        name: 'Database Updated'
      };

      await updateScheduleTemplate(updateInput);

      const templates = await db.select()
        .from(scheduleTemplatesTable)
        .where(eq(scheduleTemplatesTable.id, created.id))
        .execute();

      expect(templates).toHaveLength(1);
      expect(templates[0].name).toEqual('Database Updated');
    });

    it('should throw error when template not found', async () => {
      const updateInput: UpdateScheduleTemplateInput = {
        id: 99999,
        name: 'Non-existent'
      };

      await expect(updateScheduleTemplate(updateInput)).rejects.toThrow(/not found/i);
    });
  });

  describe('deleteScheduleTemplate', () => {
    it('should delete schedule template', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const result = await deleteScheduleTemplate(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toContain(`${created.id}`);
      expect(result.message).toContain('deleted successfully');
    });

    it('should remove template from database', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      await deleteScheduleTemplate(created.id);

      const templates = await db.select()
        .from(scheduleTemplatesTable)
        .where(eq(scheduleTemplatesTable.id, created.id))
        .execute();

      expect(templates).toHaveLength(0);
    });

    it('should throw error when template not found', async () => {
      await expect(deleteScheduleTemplate(99999)).rejects.toThrow(/not found/i);
    });
  });

  describe('edge cases', () => {
    it('should handle empty string description', async () => {
      const input: CreateScheduleTemplateInput = {
        name: 'Test Template',
        description: ''
      };

      const result = await createScheduleTemplate(input);

      // Empty string is treated as empty string, not converted to null by our handler
      expect(result.description).toEqual('');
    });

    it('should handle very long template names', async () => {
      const longName = 'A'.repeat(500);
      const input: CreateScheduleTemplateInput = {
        name: longName,
        description: 'Long name test'
      };

      const result = await createScheduleTemplate(input);

      expect(result.name).toEqual(longName);
      expect(result.description).toEqual('Long name test');
    });

    it('should handle special characters in template name', async () => {
      const specialName = 'Template with åäöñ & symbols!@#$%';
      const input: CreateScheduleTemplateInput = {
        name: specialName,
        description: 'Special characters test'
      };

      const result = await createScheduleTemplate(input);

      expect(result.name).toEqual(specialName);
    });

    it('should maintain data integrity when updating with same values', async () => {
      const created = await createScheduleTemplate(testTemplateInput);

      const updateInput: UpdateScheduleTemplateInput = {
        id: created.id,
        name: testTemplateInput.name,
        description: testTemplateInput.description
      };

      const result = await updateScheduleTemplate(updateInput);

      expect(result.name).toEqual(created.name);
      expect(result.description).toEqual(created.description);
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });
  });
});