import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { ModuleService } from "../../src/application/module-service.js";
import { connectTestDb, disconnectTestDb } from "../../test-utils/mongo.js";
import { CourseModel } from "../../src/infrastructure/models/Course.js";
import { CategoryModel } from "../../src/infrastructure/models/Category.js";
import { ModuleModel } from "../../src/infrastructure/models/Module.js";

describe("ModuleService (unit)", () => {
  let service: ModuleService;
  let courseId: string;
  let categoryId: string;

  beforeAll(async () => {
    await connectTestDb();
    service = new ModuleService();

    const course = await CourseModel.create({
      _id: new mongoose.Types.ObjectId(),
      title: "Test Course",
      description: "Desc",
      internalIdent:'INTERNAL',
      courseCode: "MOD1",
      joinCode: "JOIN01",
      owner: new mongoose.Types.ObjectId(),
      hideFromGlobal: false,
      joinFromCode: true
    });

    courseId = course._id.toString();

    const cat = await CategoryModel.create({
      _id: new mongoose.Types.ObjectId(),
      title: "Week 1",
      course: courseId
    });

    categoryId = cat._id.toString();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it("generateOrderKey returns midpoint when bounded", () => {
    const key = service.generateOrderKey(1000, 2000);
    expect(key).toBe(1500);
  });

  it("createCat creates a category", async () => {
    const cat = await service.createCat(courseId, "Week 2");

    const found = await CategoryModel.findById(cat._id);
    expect(found).toBeTruthy();
    expect(found?.title).toBe("Week 2");
  });

  it("createModule creates module at end of category", async () => {
    const mod = await service.createModule(
      "Intro",
      "Hello world",
      categoryId,
      null,
      null,
      courseId
    );

    const found = await ModuleModel.findById(mod._id);
    expect(found).toBeTruthy();
    expect(found?.title).toBe("Intro");
    expect(found?.orderKey).toBeGreaterThan(0);
  });

  it("getModules(main) returns locked main page", async () => {
    const main = await ModuleModel.create({
      _id: new mongoose.Types.ObjectId(),
      title: "MAIN_PAGE",
      pageContent: "base64",
      category: categoryId,
      course: courseId,
      locked: true,
      orderKey: 0
    });

    const res = await service.getModules(courseId, "main");
    // @ts-ignore
    expect(res.found._id.toString()).toBe(main._id.toString());
  });

  it("updateContent updates module content", async () => {
    const mod = await service.createModule(
      "Edit Me",
      "Old",
      categoryId,
      null,
      null,
      courseId
    );

    const res = await service.updateContent("New Content", mod._id.toString());

    expect(res.foundModule.pageContent).toBe("New Content");
  });

  it("throws if course does not exist", async () => {
    await expect(
      service.getModules(new mongoose.Types.ObjectId().toString(), null)
    ).rejects.toThrow("NO_COURSE");
  });
});
