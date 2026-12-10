import Dexie, { type Table } from "dexie";
import type {
  Question,
  RecordItem,
  Inspiration,
  Category,
  Tag,
  QuestionTag,
  RelatedQuestion,
  Attachment,
  Activity,
  Setting,
} from "../types/models";
import { defaultCategories } from "../types/models";
export class ArchiveDatabase extends Dexie {
  questions!: Table<Question, string>;
  subQuestions!: Table<RecordItem, string>;
  references!: Table<RecordItem, string>;
  opinions!: Table<RecordItem, string>;
  conversations!: Table<RecordItem, string>;
  conclusions!: Table<RecordItem, string>;
  inspirations!: Table<Inspiration, string>;
  categories!: Table<Category, string>;
  tags!: Table<Tag, string>;
  questionTags!: Table<QuestionTag, string>;
  relatedQuestions!: Table<RelatedQuestion, string>;
  attachments!: Table<Attachment, string>;
  activities!: Table<Activity, string>;
  settings!: Table<Setting, string>;
  constructor(name = "QuestionArchiveDB") {
    super(name);
    this.version(1).stores({
      questions:
        "id,&fileNumber,categoryId,status,isFavorite,createdAt,updatedAt,deletedAt",
      subQuestions: "id,questionId,sortOrder",
      references: "id,questionId",
      opinions: "id,questionId",
      conversations: "id,questionId",
      conclusions: "id,questionId,version",
      inspirations: "id,status,createdAt",
      categories: "id,&name,sortOrder",
      tags: "id,&name",
      questionTags: "id,questionId,tagId",
      relatedQuestions: "id,questionId,relatedId",
      attachments: "id,questionId",
      activities: "id,questionId,createdAt",
      settings: "id",
    });
    this.on("populate", (tx) => {
      const now = Date.now();
      return tx
        .table("categories")
        .bulkAdd(
          defaultCategories.map(([name, color], index) => ({
            id: `default-${index}`,
            name,
            color,
            description: "",
            icon: "folder",
            sortOrder: index,
            isDefault: true,
            createdAt: now,
            updatedAt: now,
          })),
        );
    });
  }
}
export const db = new ArchiveDatabase();
export const tableNames = [
  "questions",
  "subQuestions",
  "references",
  "opinions",
  "conversations",
  "conclusions",
  "inspirations",
  "categories",
  "tags",
  "questionTags",
  "relatedQuestions",
  "attachments",
  "activities",
  "settings",
] as const;
