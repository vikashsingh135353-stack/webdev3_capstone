import { Answer, Question, Vote } from '../models/index.js';
import { reverseAnswerReputation } from './reputation.js';

async function cleanUpAnswer(answer) {
  await Vote.deleteMany({ answer: answer._id });
  await reverseAnswerReputation(answer);
}

export async function deleteAnswer(id) {
  // findOneAndDelete is atomic, so the clean-up can only run once.
  const answer = await Answer.findByIdAndDelete(id);
  if (!answer) return false;
  await Question.updateOne({ _id: answer.question }, { $inc: { answerCount: -1 } });
  await Question.updateOne({ _id: answer.question, acceptedAnswer: answer._id }, { acceptedAnswer: null });
  await cleanUpAnswer(answer);
  return true;
}

export async function deleteQuestion(id) {
  const question = await Question.findByIdAndDelete(id);
  if (!question) return false;
  const answers = await Answer.find({ question: question._id });
  for (const answer of answers) {
    await Answer.deleteOne({ _id: answer._id });
    await cleanUpAnswer(answer);
  }
  return true;
}
