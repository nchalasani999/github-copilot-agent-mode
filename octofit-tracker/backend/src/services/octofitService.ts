import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose, { Types } from 'mongoose';

export async function listActivities() {
  return Activity.find().lean();
}

function badRequest(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

function notFound(message: string) {
  return Object.assign(new Error(message), { status: 404 });
}

function requestObject(input: unknown): Record<string, unknown> {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw badRequest('A JSON object is required');
  }
  return input as Record<string, unknown>;
}

function requiredText(value: unknown, field: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw badRequest(`${field} is required`);
  }
  return value.trim();
}

function objectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
    throw badRequest(`${field} must be a valid ID`);
  }
  return new Types.ObjectId(value);
}

export async function createActivity(input: unknown) {
  const body = requestObject(input);
  const userId = objectId(body.userId, 'userId');
  const teamId = objectId(body.teamId, 'teamId');
  const type = requiredText(body.type, 'type');
  const minutes = body.minutes;
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1) {
    throw badRequest('minutes must be a positive whole number');
  }

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists || !teamExists) {
    throw notFound('The specified user or team does not exist');
  }

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = requestObject(input);
  const name = requiredText(body.name, 'name');
  const mascot = requiredText(body.mascot, 'mascot');
  const membersInput = body.members ?? [];
  if (!Array.isArray(membersInput)) {
    throw badRequest('members must be an array of user IDs');
  }
  const members = [...new Set(membersInput.map((member) => objectId(member, 'member ID').toString()))]
    .map((member) => new Types.ObjectId(member));
  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== members.length) {
      throw badRequest('Every team member must reference an existing user');
    }
  }
  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function activityFocus(type: string) {
  const normalizedType = type.toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'swim', 'swimming'].includes(normalizedType)) {
    return 'endurance';
  }
  if (['strength', 'weights', 'weight training'].includes(normalizedType)) return 'strength';
  if (['yoga', 'stretch', 'stretching', 'mobility'].includes(normalizedType)) return 'mobility';
  return undefined;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw notFound('No user was found for that email address');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1, _id: -1 }).lean();
  const recentFocus = recentActivity ? activityFocus(recentActivity.type) : undefined;
  const candidateFocuses = [...new Set([recentFocus, user.fitnessGoal].filter((focus): focus is string => Boolean(focus)))];

  for (const focus of candidateFocuses) {
    const workouts = await Workout.find({ focus }).sort({ title: 1 }).lean();
    if (workouts.length > 0) {
      const reason = recentFocus === focus
        ? `Recommended based on your recent ${recentActivity?.type} activity.`
        : `Recommended to support your ${user.fitnessGoal} fitness goal.`;
      return workouts.map((workout) => ({ ...workout, reason }));
    }
  }

  const workouts = await Workout.find().sort({ title: 1 }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: `Suggested as a general workout while supporting your ${user.fitnessGoal} fitness goal.`,
  }));
}

export { User };
