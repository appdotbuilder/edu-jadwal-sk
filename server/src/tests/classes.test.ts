import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { classesTable } from '../db/schema';
import { type CreateClassInput, type UpdateClassInput } from '../schema';
import { getClasses, createClass, updateClass, deleteClass } from '../handlers/classes';
import { eq } from 'drizzle-orm';

// Test data
const testClassInput: CreateClassInput = {
  level: 1,
  group: 'A',
  name: '1A - Kelas Satu A'
};

const testClassInput2: CreateClassInput = {
  level: 2,
  group: 'B',
  name: '2B - Kelas Dua B'
};

describe('Classes Handlers', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('createClass', () => {
    it('should create a new class', async () => {
      const result = await createClass(testClassInput);

      expect(result.level).toEqual(1);
      expect(result.group).toEqual('A');
      expect(result.name).toEqual('1A - Kelas Satu A');
      expect(result.id).toBeDefined();
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save class to database', async () => {
      const result = await createClass(testClassInput);

      const classes = await db.select()
        .from(classesTable)
        .where(eq(classesTable.id, result.id))
        .execute();

      expect(classes).toHaveLength(1);
      expect(classes[0].level).toEqual(1);
      expect(classes[0].group).toEqual('A');
      expect(classes[0].name).toEqual('1A - Kelas Satu A');
      expect(classes[0].created_at).toBeInstanceOf(Date);
      expect(classes[0].updated_at).toBeInstanceOf(Date);
    });

    it('should create multiple classes with different levels and groups', async () => {
      const class1 = await createClass(testClassInput);
      const class2 = await createClass(testClassInput2);

      expect(class1.level).toEqual(1);
      expect(class1.group).toEqual('A');
      expect(class2.level).toEqual(2);
      expect(class2.group).toEqual('B');
      expect(class1.id).not.toEqual(class2.id);
    });
  });

  describe('getClasses', () => {
    it('should return empty array when no classes exist', async () => {
      const result = await getClasses();
      expect(result).toEqual([]);
    });

    it('should return all classes', async () => {
      // Create test classes
      await createClass(testClassInput);
      await createClass(testClassInput2);

      const result = await getClasses();

      expect(result).toHaveLength(2);
      expect(result[0].level).toEqual(1);
      expect(result[0].group).toEqual('A');
      expect(result[1].level).toEqual(2);
      expect(result[1].group).toEqual('B');
    });

    it('should return classes with all required fields', async () => {
      await createClass(testClassInput);

      const result = await getClasses();

      expect(result).toHaveLength(1);
      const classItem = result[0];
      expect(classItem.id).toBeDefined();
      expect(classItem.level).toBeDefined();
      expect(classItem.group).toBeDefined();
      expect(classItem.name).toBeDefined();
      expect(classItem.created_at).toBeInstanceOf(Date);
      expect(classItem.updated_at).toBeInstanceOf(Date);
    });
  });

  describe('updateClass', () => {
    it('should update a class with all fields', async () => {
      const createdClass = await createClass(testClassInput);
      
      const updateInput: UpdateClassInput = {
        id: createdClass.id,
        level: 3,
        group: 'C',
        name: '3C - Kelas Tiga C'
      };

      const result = await updateClass(updateInput);

      expect(result.id).toEqual(createdClass.id);
      expect(result.level).toEqual(3);
      expect(result.group).toEqual('C');
      expect(result.name).toEqual('3C - Kelas Tiga C');
      expect(result.updated_at).toBeInstanceOf(Date);
      expect(result.updated_at > createdClass.updated_at).toBe(true);
    });

    it('should update only specified fields', async () => {
      const createdClass = await createClass(testClassInput);
      
      const updateInput: UpdateClassInput = {
        id: createdClass.id,
        name: 'Updated Class Name'
      };

      const result = await updateClass(updateInput);

      expect(result.id).toEqual(createdClass.id);
      expect(result.level).toEqual(1); // unchanged
      expect(result.group).toEqual('A'); // unchanged
      expect(result.name).toEqual('Updated Class Name');
    });

    it('should update class in database', async () => {
      const createdClass = await createClass(testClassInput);
      
      const updateInput: UpdateClassInput = {
        id: createdClass.id,
        level: 4,
        group: 'D'
      };

      await updateClass(updateInput);

      const classes = await db.select()
        .from(classesTable)
        .where(eq(classesTable.id, createdClass.id))
        .execute();

      expect(classes).toHaveLength(1);
      expect(classes[0].level).toEqual(4);
      expect(classes[0].group).toEqual('D');
      expect(classes[0].name).toEqual('1A - Kelas Satu A'); // unchanged
    });

    it('should throw error when class not found', async () => {
      const updateInput: UpdateClassInput = {
        id: 999,
        name: 'Non-existent Class'
      };

      expect(updateClass(updateInput)).rejects.toThrow(/not found/i);
    });
  });

  describe('deleteClass', () => {
    it('should delete an existing class', async () => {
      const createdClass = await createClass(testClassInput);

      const result = await deleteClass(createdClass.id);

      expect(result.success).toBe(true);
      expect(result.message).toEqual(`Class with id ${createdClass.id} deleted successfully`);
    });

    it('should remove class from database', async () => {
      const createdClass = await createClass(testClassInput);

      await deleteClass(createdClass.id);

      const classes = await db.select()
        .from(classesTable)
        .where(eq(classesTable.id, createdClass.id))
        .execute();

      expect(classes).toHaveLength(0);
    });

    it('should return failure when class not found', async () => {
      const result = await deleteClass(999);

      expect(result.success).toBe(false);
      expect(result.message).toEqual('Class with id 999 not found');
    });

    it('should not affect other classes when deleting', async () => {
      const class1 = await createClass(testClassInput);
      const class2 = await createClass(testClassInput2);

      await deleteClass(class1.id);

      const remainingClasses = await getClasses();
      expect(remainingClasses).toHaveLength(1);
      expect(remainingClasses[0].id).toEqual(class2.id);
      expect(remainingClasses[0].level).toEqual(2);
      expect(remainingClasses[0].group).toEqual('B');
    });
  });

  describe('edge cases and validation', () => {
    it('should handle class with minimum valid level', async () => {
      const minLevelInput: CreateClassInput = {
        level: 1,
        group: 'A',
        name: 'Minimum Level Class'
      };

      const result = await createClass(minLevelInput);
      expect(result.level).toEqual(1);
    });

    it('should handle class with high level number', async () => {
      const highLevelInput: CreateClassInput = {
        level: 12,
        group: 'IPA1',
        name: '12 IPA 1'
      };

      const result = await createClass(highLevelInput);
      expect(result.level).toEqual(12);
      expect(result.group).toEqual('IPA1');
    });

    it('should handle empty partial updates', async () => {
      const createdClass = await createClass(testClassInput);
      
      const updateInput: UpdateClassInput = {
        id: createdClass.id
      };

      const result = await updateClass(updateInput);

      // Should return existing data unchanged except updated_at
      expect(result.level).toEqual(createdClass.level);
      expect(result.group).toEqual(createdClass.group);
      expect(result.name).toEqual(createdClass.name);
      expect(result.updated_at > createdClass.updated_at).toBe(true);
    });
  });
});