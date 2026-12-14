import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function inputError(message: string) {
  return Object.assign(new Error(message), { status: 400 });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw inputError('Invalid activity input');
  }

  const { userId, teamId, type, minutes } = input as {
    userId?: unknown;
    teamId?: unknown;
    type?: unknown;
    minutes?: unknown;
  };

  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw inputError('Invalid activity input');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw inputError('User or team not found');
  }
  if (user.team?.toString() !== team._id.toString()) {
    throw inputError('User does not belong to team');
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw inputError('Invalid team input');
  }

  const { name, mascot, members = [] } = input as {
    name?: unknown;
    mascot?: unknown;
    members?: unknown;
  };

  if (
    typeof name !== 'string' ||
    name.trim().length === 0 ||
    typeof mascot !== 'string' ||
    mascot.trim().length === 0 ||
    !Array.isArray(members)
  ) {
    throw inputError('Invalid team input');
  }

  if (members.some((memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId))) {
    throw inputError('Invalid team member');
  }

  const users = await Promise.all(members.map((memberId) => User.findById(memberId).lean()));
  if (users.some((user) => !user)) {
    throw inputError('Team member not found');
  }

  const memberIds = Array.from(new Set(users.map((user) => user!._id.toString())));
  const team = await Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });

  await Promise.all(
    users.map(async (user) => {
      if (user?.team && user.team.toString() !== team._id.toString()) {
        await Team.updateOne({ _id: user.team }, { $pull: { members: user._id } });
      }
    }),
  );
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map((entry) => entry._id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()),
      totalPoints: entry.totalPoints,
    }))
    .filter((entry): entry is { teamName: string; totalPoints: number } => Boolean(entry.teamName))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const activities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();
  const activityTypes = new Set(activities.map((activity) => activity.type.toLowerCase()));
  const patternFocus =
    activityTypes.has('strength') || activityTypes.has('weightlifting')
      ? 'strength'
      : activityTypes.has('run') || activityTypes.has('cycle') || activityTypes.has('cardio')
        ? 'endurance'
        : user.fitnessGoal;

  const workouts = await Workout.find({ focus: patternFocus }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: activityTypes.size > 0
      ? `Matched to your ${[...activityTypes].join(', ')} activity pattern and ${patternFocus} focus`
      : `Matched to your ${patternFocus} fitness goal`,
  }));
}

export { User };
