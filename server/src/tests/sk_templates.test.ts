import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { 
  skTemplatesTable, 
  schoolsTable, 
  academicYearsTable,
  teachersTable,
  subjectsTable,
  classesTable,
  additionalTasksTable,
  jtmAssignmentsTable,
  additionalTaskAssignmentsTable
} from '../db/schema';
import { 
  type CreateSkTemplateInput, 
  type UpdateSkTemplateInput, 
  type GenerateSkDocumentInput 
} from '../schema';
import { 
  getSKTemplates, 
  createSKTemplate, 
  updateSKTemplate, 
  deleteSKTemplate,
  generateSKDocument,
  previewSKDocument 
} from '../handlers/sk_templates';
import { eq } from 'drizzle-orm';

// Test inputs
const testTemplateInput: CreateSkTemplateInput = {
  name: 'SK Pembagian Tugas Test',
  content: `
    <h1>SURAT KEPUTUSAN KEPALA SEKOLAH</h1>
    <h2>{{school_name}}</h2>
    <p>NPSN: {{school_npsn}}</p>
    <p>Alamat: {{school_address}}</p>
    <p>Tentang: Pembagian Tugas Mengajar {{academic_year}}</p>
    <p>Kurikulum: {{curriculum}}</p>
    <p>Tanggal: {{generated_date}}</p>
    
    <h3>PEMBAGIAN TUGAS MENGAJAR:</h3>
    {{assignment_table}}
    
    <h3>TUGAS TAMBAHAN:</h3>
    {{tasks_table}}
    
    <p>Kepala Sekolah,</p>
    <p>{{principal_name}}</p>
    <p>NIP: {{principal_nip}}</p>
  `
};

const testUpdateInput: UpdateSkTemplateInput = {
  id: 1,
  name: 'Updated SK Template',
  content: 'Updated template content with {{academic_year}} placeholder'
};

describe('SK Templates Handler', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  describe('getSKTemplates', () => {
    it('should return empty array when no templates exist', async () => {
      const result = await getSKTemplates();
      expect(result).toEqual([]);
    });

    it('should return all SK templates', async () => {
      // Create test templates
      await db.insert(skTemplatesTable).values([
        { name: 'Template 1', content: 'Content 1' },
        { name: 'Template 2', content: 'Content 2' }
      ]).execute();

      const result = await getSKTemplates();
      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Template 1');
      expect(result[1].name).toBe('Template 2');
      expect(result[0].created_at).toBeInstanceOf(Date);
      expect(result[0].updated_at).toBeInstanceOf(Date);
    });
  });

  describe('createSKTemplate', () => {
    it('should create a new SK template', async () => {
      const result = await createSKTemplate(testTemplateInput);

      expect(result.id).toBeDefined();
      expect(result.name).toBe('SK Pembagian Tugas Test');
      expect(result.content).toBe(testTemplateInput.content);
      expect(result.created_at).toBeInstanceOf(Date);
      expect(result.updated_at).toBeInstanceOf(Date);
    });

    it('should save SK template to database', async () => {
      const result = await createSKTemplate(testTemplateInput);

      const templates = await db.select()
        .from(skTemplatesTable)
        .where(eq(skTemplatesTable.id, result.id))
        .execute();

      expect(templates).toHaveLength(1);
      expect(templates[0].name).toBe('SK Pembagian Tugas Test');
      expect(templates[0].content).toBe(testTemplateInput.content);
    });
  });

  describe('updateSKTemplate', () => {
    it('should update an existing SK template', async () => {
      // Create initial template
      const created = await createSKTemplate(testTemplateInput);
      
      const updateData = {
        id: created.id,
        name: 'Updated Template Name',
        content: 'Updated content'
      };

      const result = await updateSKTemplate(updateData);

      expect(result.id).toBe(created.id);
      expect(result.name).toBe('Updated Template Name');
      expect(result.content).toBe('Updated content');
      expect(result.updated_at).toBeInstanceOf(Date);
      expect(result.updated_at.getTime()).toBeGreaterThan(created.updated_at.getTime());
    });

    it('should update only provided fields', async () => {
      const created = await createSKTemplate(testTemplateInput);
      
      const result = await updateSKTemplate({
        id: created.id,
        name: 'Only Name Updated'
      });

      expect(result.name).toBe('Only Name Updated');
      expect(result.content).toBe(testTemplateInput.content); // Should remain unchanged
    });

    it('should throw error for non-existent template', async () => {
      expect(updateSKTemplate({ id: 999, name: 'Test' }))
        .rejects.toThrow(/not found/i);
    });
  });

  describe('deleteSKTemplate', () => {
    it('should delete an existing SK template', async () => {
      const created = await createSKTemplate(testTemplateInput);
      
      const result = await deleteSKTemplate(created.id);

      expect(result.success).toBe(true);
      expect(result.message).toContain(`id ${created.id} deleted successfully`);

      // Verify deletion
      const templates = await db.select()
        .from(skTemplatesTable)
        .where(eq(skTemplatesTable.id, created.id))
        .execute();

      expect(templates).toHaveLength(0);
    });

    it('should throw error for non-existent template', async () => {
      expect(deleteSKTemplate(999))
        .rejects.toThrow(/not found/i);
    });
  });

  describe('generateSKDocument', () => {
    let templateId: number;
    let schoolId: number;
    let academicYearId: number;
    let teacherId: number;
    let subjectId: number;
    let classId: number;
    let additionalTaskId: number;

    beforeEach(async () => {
      // Create prerequisite data
      const template = await db.insert(skTemplatesTable).values(testTemplateInput).returning().execute();
      templateId = template[0].id;

      const school = await db.insert(schoolsTable).values({
        name: 'Test School',
        npsn: '12345678',
        address: 'Test Address',
        principal_name: 'Test Principal',
        principal_nip: '123456789'
      }).returning().execute();
      schoolId = school[0].id;

      const academicYear = await db.insert(academicYearsTable).values({
        year: '2024/2025',
        semester: 1,
        curriculum: 'Kurikulum Merdeka',
        total_time_allocation: 40
      }).returning().execute();
      academicYearId = academicYear[0].id;

      const teacher = await db.insert(teachersTable).values({
        name: 'Test Teacher',
        nip_nuptk: '987654321',
        start_date: '2020-01-01',
        education: 'S1 Pendidikan'
      }).returning().execute();
      teacherId = teacher[0].id;

      const subject = await db.insert(subjectsTable).values({
        code: 'MTK',
        name: 'Matematika',
        time_allocation: 4
      }).returning().execute();
      subjectId = subject[0].id;

      const classData = await db.insert(classesTable).values({
        level: 7,
        group: 'A',
        name: '7A'
      }).returning().execute();
      classId = classData[0].id;

      const additionalTask = await db.insert(additionalTasksTable).values({
        name: 'Wali Kelas',
        description: 'Tugas sebagai wali kelas',
        equivalent: 2
      }).returning().execute();
      additionalTaskId = additionalTask[0].id;
    });

    it('should generate SK document successfully', async () => {
      // Create some assignments
      await db.insert(jtmAssignmentsTable).values({
        academic_year_id: academicYearId,
        class_id: classId,
        subject_id: subjectId,
        teacher_id: teacherId,
        time_allocation: 4
      }).execute();

      await db.insert(additionalTaskAssignmentsTable).values({
        additional_task_id: additionalTaskId,
        teacher_id: teacherId,
        academic_year_id: academicYearId
      }).execute();

      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      const result = await generateSKDocument(input);

      expect(result.success).toBe(true);
      expect(result.document).toContain('Test School');
      expect(result.document).toContain('12345678'); // NPSN
      expect(result.document).toContain('Test Address');
      expect(result.document).toContain('Test Principal');
      expect(result.document).toContain('123456789'); // Principal NIP
      expect(result.document).toContain('2024/2025 Semester 1');
      expect(result.document).toContain('Kurikulum Merdeka');
      expect(result.document).toContain('Test Teacher');
      expect(result.document).toContain('Matematika');
      expect(result.document).toContain('7A');
      expect(result.document).toContain('Wali Kelas');
      expect(result.filename).toMatch(/SK_2024_2025_S1_\d{4}-\d{2}-\d{2}\.html/);
    });

    it('should handle empty assignments gracefully', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      const result = await generateSKDocument(input);

      expect(result.success).toBe(true);
      expect(result.document).toContain('Test School');
      // Check for empty table structure (flexible with whitespace)
      expect(result.document).toMatch(/<tbody>\s*<\/tbody>/); // Empty table bodies
    });

    it('should throw error for non-existent template', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: 999,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      expect(generateSKDocument(input))
        .rejects.toThrow(/template.*not found/i);
    });

    it('should throw error for non-existent school', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: 999,
        academic_year_id: academicYearId
      };

      expect(generateSKDocument(input))
        .rejects.toThrow(/school.*not found/i);
    });

    it('should throw error for non-existent academic year', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: 999
      };

      expect(generateSKDocument(input))
        .rejects.toThrow(/academic year.*not found/i);
    });
  });

  describe('previewSKDocument', () => {
    let templateId: number;
    let schoolId: number;
    let academicYearId: number;
    let teacherId: number;
    let subjectId: number;
    let classId: number;
    let additionalTaskId: number;

    beforeEach(async () => {
      // Create prerequisite data
      const template = await db.insert(skTemplatesTable).values(testTemplateInput).returning().execute();
      templateId = template[0].id;

      const school = await db.insert(schoolsTable).values({
        name: 'Preview School',
        npsn: '87654321',
        address: 'Preview Address',
        principal_name: 'Preview Principal',
        principal_nip: '987654321'
      }).returning().execute();
      schoolId = school[0].id;

      const academicYear = await db.insert(academicYearsTable).values({
        year: '2025/2026',
        semester: 2,
        curriculum: 'Kurikulum 2013',
        total_time_allocation: 38
      }).returning().execute();
      academicYearId = academicYear[0].id;

      const teacher = await db.insert(teachersTable).values({
        name: 'Preview Teacher',
        nip_nuptk: '111222333',
        start_date: '2021-01-01',
        education: 'S2 Pendidikan'
      }).returning().execute();
      teacherId = teacher[0].id;

      const subject = await db.insert(subjectsTable).values({
        code: 'IPA',
        name: 'IPA Terpadu',
        time_allocation: 5
      }).returning().execute();
      subjectId = subject[0].id;

      const classData = await db.insert(classesTable).values({
        level: 8,
        group: 'B',
        name: '8B'
      }).returning().execute();
      classId = classData[0].id;

      const additionalTask = await db.insert(additionalTasksTable).values({
        name: 'Koordinator OSIS',
        description: 'Tugas koordinator OSIS',
        equivalent: 3
      }).returning().execute();
      additionalTaskId = additionalTask[0].id;
    });

    it('should generate preview successfully', async () => {
      // Create some assignments for counting
      await db.insert(jtmAssignmentsTable).values({
        academic_year_id: academicYearId,
        class_id: classId,
        subject_id: subjectId,
        teacher_id: teacherId,
        time_allocation: 5
      }).execute();

      await db.insert(additionalTaskAssignmentsTable).values({
        additional_task_id: additionalTaskId,
        teacher_id: teacherId,
        academic_year_id: academicYearId
      }).execute();

      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      const result = await previewSKDocument(input);

      expect(result.success).toBe(true);
      expect(result.preview).toContain('Preview School');
      expect(result.preview).toContain('2025/2026 Semester 2');
      expect(result.preview).toContain('Preview Principal');
      expect(result.preview).toContain('Kurikulum 2013');
      expect(result.preview).toContain('[Tabel Pembagian JTM - 1 penugasan]');
      expect(result.preview).toContain('[Tabel Tugas Tambahan - 1 penugasan]');

      expect(result.placeholders.academic_year).toBe('2025/2026 Semester 2');
      expect(result.placeholders.school_name).toBe('Preview School');
      expect(result.placeholders.principal_name).toBe('Preview Principal');
      expect(result.placeholders.assignments_count).toBe(1);
      expect(result.placeholders.tasks_count).toBe(1);
      expect(result.placeholders.generated_date).toMatch(/\d{1,2}\s\w+\s\d{4}/);
    });

    it('should handle zero assignments and tasks', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      const result = await previewSKDocument(input);

      expect(result.success).toBe(true);
      expect(result.placeholders.assignments_count).toBe(0);
      expect(result.placeholders.tasks_count).toBe(0);
      expect(result.preview).toContain('[Tabel Pembagian JTM - 0 penugasan]');
      expect(result.preview).toContain('[Tabel Tugas Tambahan - 0 penugasan]');
    });

    it('should throw error for non-existent template', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: 999,
        school_id: schoolId,
        academic_year_id: academicYearId
      };

      expect(previewSKDocument(input))
        .rejects.toThrow(/template.*not found/i);
    });

    it('should throw error for non-existent school', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: 999,
        academic_year_id: academicYearId
      };

      expect(previewSKDocument(input))
        .rejects.toThrow(/school.*not found/i);
    });

    it('should throw error for non-existent academic year', async () => {
      const input: GenerateSkDocumentInput = {
        template_id: templateId,
        school_id: schoolId,
        academic_year_id: 999
      };

      expect(previewSKDocument(input))
        .rejects.toThrow(/academic year.*not found/i);
    });
  });
});