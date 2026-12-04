import db from './db.js';

const addVolunteer = async (projectId, userId) => {
  const query = `
    INSERT INTO public.project_volunteer (project_id, user_id)
    VALUES ($1, $2)
    ON CONFLICT DO NOTHING
    RETURNING project_id;
  `;

  const result = await db.query(query, [projectId, userId]);
  return result.rows[0]?.project_id ?? null;
};

const removeVolunteer = async (projectId, userId) => {
  const query = `
    DELETE FROM public.project_volunteer
    WHERE project_id = $1 AND user_id = $2
    RETURNING project_id;
  `;

  const result = await db.query(query, [projectId, userId]);
  return result.rows[0]?.project_id ?? null;
};

const getVolunteerProjectsByUserId = async (userId) => {
  const query = `
    SELECT project.project_id, project.title, project.description, project.location, project.date,
           organization.name AS organization_name
    FROM public.project_volunteer AS volunteer
    INNER JOIN public.service_project AS project
      ON project.project_id = volunteer.project_id
    INNER JOIN public.organization AS organization
      ON organization.organization_id = project.organization_id
    WHERE volunteer.user_id = $1
    ORDER BY project.date, project.project_id;
  `;

  const result = await db.query(query, [userId]);
  return result.rows;
};

const isUserVolunteering = async (projectId, userId) => {
  const query = `
    SELECT 1
    FROM public.project_volunteer
    WHERE project_id = $1 AND user_id = $2;
  `;

  const result = await db.query(query, [projectId, userId]);
  return result.rowCount > 0;
};

export { addVolunteer, removeVolunteer, getVolunteerProjectsByUserId, isUserVolunteering };
