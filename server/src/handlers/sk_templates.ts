import { db } from '../db';
import { 
  skTemplatesTable, 
  schoolsTable, 
  academicYearsTable,
  jtmAssignmentsTable,
  additionalTaskAssignmentsTable,
  teachersTable,
  subjectsTable,
  classesTable,
  additionalTasksTable
} from '../db/schema';
import { type SkTemplate, type CreateSkTemplateInput, type UpdateSkTemplateInput, type GenerateSkDocumentInput } from '../schema';
import { eq, and } from 'drizzle-orm';

/**
 * Get all SK templates from the database
 */
export async function getSKTemplates(): Promise<SkTemplate[]> {
  try {
    const results = await db.select()
      .from(skTemplatesTable)
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to get SK templates:', error);
    throw error;
  }
}

/**
 * Create a new SK template in the database
 */
export async function createSKTemplate(input: CreateSkTemplateInput): Promise<SkTemplate> {
  try {
    const result = await db.insert(skTemplatesTable)
      .values({
        name: input.name,
        content: input.content
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Failed to create SK template:', error);
    throw error;
  }
}

/**
 * Update an existing SK template in the database
 */
export async function updateSKTemplate(input: UpdateSkTemplateInput): Promise<SkTemplate> {
  try {
    const updateData: Partial<typeof skTemplatesTable.$inferInsert> = {
      updated_at: new Date()
    };

    if (input.name !== undefined) {
      updateData.name = input.name;
    }

    if (input.content !== undefined) {
      updateData.content = input.content;
    }

    const result = await db.update(skTemplatesTable)
      .set(updateData)
      .where(eq(skTemplatesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`SK template with id ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('Failed to update SK template:', error);
    throw error;
  }
}

/**
 * Delete a SK template from the database
 */
export async function deleteSKTemplate(id: number): Promise<{ success: boolean; message: string }> {
  try {
    const result = await db.delete(skTemplatesTable)
      .where(eq(skTemplatesTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`SK template with id ${id} not found`);
    }

    return {
      success: true,
      message: `SK template with id ${id} deleted successfully`
    };
  } catch (error) {
    console.error('Failed to delete SK template:', error);
    throw error;
  }
}

/**
 * Generate SK document based on template and current assignments
 */
export async function generateSKDocument(input: GenerateSkDocumentInput): Promise<{
  success: boolean;
  document: string;
  filename: string;
}> {
  try {
    // Verify template exists
    const template = await db.select()
      .from(skTemplatesTable)
      .where(eq(skTemplatesTable.id, input.template_id))
      .execute();

    if (template.length === 0) {
      throw new Error(`SK template with id ${input.template_id} not found`);
    }

    // Verify school exists
    const school = await db.select()
      .from(schoolsTable)
      .where(eq(schoolsTable.id, input.school_id))
      .execute();

    if (school.length === 0) {
      throw new Error(`School with id ${input.school_id} not found`);
    }

    // Verify academic year exists
    const academicYear = await db.select()
      .from(academicYearsTable)
      .where(eq(academicYearsTable.id, input.academic_year_id))
      .execute();

    if (academicYear.length === 0) {
      throw new Error(`Academic year with id ${input.academic_year_id} not found`);
    }

    // Get JTM assignments for the academic year
    const jtmAssignments = await db.select({
      teacher_name: teachersTable.name,
      subject_name: subjectsTable.name,
      class_name: classesTable.name,
      time_allocation: jtmAssignmentsTable.time_allocation
    })
      .from(jtmAssignmentsTable)
      .innerJoin(teachersTable, eq(jtmAssignmentsTable.teacher_id, teachersTable.id))
      .innerJoin(subjectsTable, eq(jtmAssignmentsTable.subject_id, subjectsTable.id))
      .innerJoin(classesTable, eq(jtmAssignmentsTable.class_id, classesTable.id))
      .where(eq(jtmAssignmentsTable.academic_year_id, input.academic_year_id))
      .execute();

    // Get additional task assignments for the academic year
    const additionalTaskAssignments = await db.select({
      teacher_name: teachersTable.name,
      task_name: additionalTasksTable.name,
      equivalent: additionalTasksTable.equivalent
    })
      .from(additionalTaskAssignmentsTable)
      .innerJoin(teachersTable, eq(additionalTaskAssignmentsTable.teacher_id, teachersTable.id))
      .innerJoin(additionalTasksTable, eq(additionalTaskAssignmentsTable.additional_task_id, additionalTasksTable.id))
      .where(eq(additionalTaskAssignmentsTable.academic_year_id, input.academic_year_id))
      .execute();

    // Create assignment table HTML
    const assignmentTableRows = jtmAssignments.map((assignment, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${assignment.teacher_name}</td>
        <td>${assignment.subject_name}</td>
        <td>${assignment.class_name}</td>
        <td>${assignment.time_allocation}</td>
      </tr>
    `).join('');

    const assignmentTable = `
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>
            <th>No</th>
            <th>Nama Guru</th>
            <th>Mata Pelajaran</th>
            <th>Kelas</th>
            <th>Alokasi Waktu (JP)</th>
          </tr>
        </thead>
        <tbody>
          ${assignmentTableRows}
        </tbody>
      </table>
    `;

    // Create tasks table HTML
    const tasksTableRows = additionalTaskAssignments.map((task, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${task.teacher_name}</td>
        <td>${task.task_name}</td>
        <td>${task.equivalent}</td>
      </tr>
    `).join('');

    const tasksTable = `
      <table border="1" style="border-collapse: collapse; width: 100%;">
        <thead>
          <tr>
            <th>No</th>
            <th>Nama Guru</th>
            <th>Tugas Tambahan</th>
            <th>Setara JP</th>
          </tr>
        </thead>
        <tbody>
          ${tasksTableRows}
        </tbody>
      </table>
    `;

    // Replace placeholders in template content
    const generatedDate = new Date().toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let document = template[0].content
      .replace(/\{\{academic_year\}\}/g, `${academicYear[0].year} Semester ${academicYear[0].semester}`)
      .replace(/\{\{generated_date\}\}/g, generatedDate)
      .replace(/\{\{school_name\}\}/g, school[0].name)
      .replace(/\{\{school_npsn\}\}/g, school[0].npsn)
      .replace(/\{\{school_address\}\}/g, school[0].address)
      .replace(/\{\{principal_name\}\}/g, school[0].principal_name)
      .replace(/\{\{principal_nip\}\}/g, school[0].principal_nip)
      .replace(/\{\{assignment_table\}\}/g, assignmentTable)
      .replace(/\{\{tasks_table\}\}/g, tasksTable)
      .replace(/\{\{curriculum\}\}/g, academicYear[0].curriculum);

    const filename = `SK_${academicYear[0].year.replace('/', '_')}_S${academicYear[0].semester}_${new Date().toISOString().split('T')[0]}.html`;

    return {
      success: true,
      document,
      filename
    };
  } catch (error) {
    console.error('Failed to generate SK document:', error);
    throw error;
  }
}

/**
 * Preview SK document generation (without saving)
 */
export async function previewSKDocument(input: GenerateSkDocumentInput): Promise<{
  success: boolean;
  preview: string;
  placeholders: {
    academic_year: string;
    generated_date: string;
    school_name: string;
    principal_name: string;
    assignments_count: number;
    tasks_count: number;
  };
}> {
  try {
    // Verify template exists
    const template = await db.select()
      .from(skTemplatesTable)
      .where(eq(skTemplatesTable.id, input.template_id))
      .execute();

    if (template.length === 0) {
      throw new Error(`SK template with id ${input.template_id} not found`);
    }

    // Verify school exists
    const school = await db.select()
      .from(schoolsTable)
      .where(eq(schoolsTable.id, input.school_id))
      .execute();

    if (school.length === 0) {
      throw new Error(`School with id ${input.school_id} not found`);
    }

    // Verify academic year exists
    const academicYear = await db.select()
      .from(academicYearsTable)
      .where(eq(academicYearsTable.id, input.academic_year_id))
      .execute();

    if (academicYear.length === 0) {
      throw new Error(`Academic year with id ${input.academic_year_id} not found`);
    }

    // Count assignments and tasks
    const assignmentsCount = await db.select()
      .from(jtmAssignmentsTable)
      .where(eq(jtmAssignmentsTable.academic_year_id, input.academic_year_id))
      .execute();

    const tasksCount = await db.select()
      .from(additionalTaskAssignmentsTable)
      .where(eq(additionalTaskAssignmentsTable.academic_year_id, input.academic_year_id))
      .execute();

    const generatedDate = new Date().toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    // Create preview with placeholder values
    const preview = template[0].content
      .replace(/\{\{academic_year\}\}/g, `${academicYear[0].year} Semester ${academicYear[0].semester}`)
      .replace(/\{\{generated_date\}\}/g, generatedDate)
      .replace(/\{\{school_name\}\}/g, school[0].name)
      .replace(/\{\{school_npsn\}\}/g, school[0].npsn)
      .replace(/\{\{school_address\}\}/g, school[0].address)
      .replace(/\{\{principal_name\}\}/g, school[0].principal_name)
      .replace(/\{\{principal_nip\}\}/g, school[0].principal_nip)
      .replace(/\{\{assignment_table\}\}/g, `[Tabel Pembagian JTM - ${assignmentsCount.length} penugasan]`)
      .replace(/\{\{tasks_table\}\}/g, `[Tabel Tugas Tambahan - ${tasksCount.length} penugasan]`)
      .replace(/\{\{curriculum\}\}/g, academicYear[0].curriculum);

    return {
      success: true,
      preview,
      placeholders: {
        academic_year: `${academicYear[0].year} Semester ${academicYear[0].semester}`,
        generated_date: generatedDate,
        school_name: school[0].name,
        principal_name: school[0].principal_name,
        assignments_count: assignmentsCount.length,
        tasks_count: tasksCount.length
      }
    };
  } catch (error) {
    console.error('Failed to preview SK document:', error);
    throw error;
  }
}