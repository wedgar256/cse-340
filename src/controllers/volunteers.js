import { getProjectDetails } from '../models/projects.js';
import { addVolunteer, removeVolunteer, getVolunteerProjectsByUserId } from '../models/volunteers.js';

const parseProjectId = (value) => {
  if (!/^\d+$/.test(value)) return null;
  const projectId = Number(value);
  return Number.isSafeInteger(projectId) && projectId > 0 ? projectId : null;
};

const processVolunteer = async (req, res) => {
  const projectId = parseProjectId(req.params.projectId);
  const projectDetails = projectId ? await getProjectDetails(projectId) : null;
  if (!projectDetails) {
    const err = new Error('Project Not Found');
    err.status = 404;
    throw err;
  }

  try {
    await addVolunteer(projectId, req.session.user.user_id);
    req.flash('success', 'You have volunteered for this project.');
  } catch (error) {
    console.error('Add volunteer failed:', error);
    req.flash('error', 'There was an error signing up to volunteer. Please try again.');
  }

  return res.redirect(`/project/${projectId}`);
};

const processRemoveVolunteer = async (req, res) => {
  const projectId = parseProjectId(req.params.projectId);
  const projectDetails = projectId ? await getProjectDetails(projectId) : null;
  if (!projectDetails) {
    const err = new Error('Project Not Found');
    err.status = 404;
    throw err;
  }

  try {
    await removeVolunteer(projectId, req.session.user.user_id);
    req.flash('success', 'You have been removed from this project.');
  } catch (error) {
    console.error('Remove volunteer failed:', error);
    req.flash('error', 'There was an error removing your volunteer sign-up. Please try again.');
  }

  const redirectTo = req.body.redirectTo === '/volunteering' ? '/volunteering' : `/project/${projectId}`;
  return res.redirect(redirectTo);
};

const showVolunteeringPage = async (req, res) => {
  const projects = await getVolunteerProjectsByUserId(req.session.user.user_id);
  res.render('volunteering', {
    title: 'My Volunteering',
    projects,
  });
};

export { processVolunteer, processRemoveVolunteer, showVolunteeringPage };
