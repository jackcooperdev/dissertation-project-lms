import {describe, it, expect, vi, beforeEach} from "vitest"

import {
    handleContentUpload,
    getContent
} from "../../content/src/services/content.js"


// Mocks


const mockCourseModel = {
    findOne: vi.fn()
}

const mockAssignmentModel = {
    findOne: vi.fn()
}

const mockFileModel = function (data: any) {
    return {
        ...data,
        save: vi.fn()
    }
}

mockFileModel.findOne = vi.fn()

const mockUploadFile = vi.fn()
const mockGenerateURL = vi.fn()

const user = {
    _id: "6960edaa5bfb62206ad7ee5d"
}

const file = {
    path: "/tmp/file.txt",
    originalname: "file.txt"
}



describe("Content Service Unit Tests", () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    
    // handleContentUpload
    

    it("rejects missing file", async () => {
        const result = await handleContentUpload(
            {},
            null,
            user,
            mockCourseModel as any,
            mockAssignmentModel as any,
            mockFileModel as any,
            mockUploadFile,
            mockGenerateURL
        )

        expect(result.status).toBe(400)
        expect(result.error).toBe("No file uploaded")
    })

    it("blocks unauthorized course uploads", async () => {
        mockCourseModel.findOne.mockResolvedValue({
            owner: "someone_else",
            instructors: []
        })

        const result = await handleContentUpload(
            {course: "c1", type: "course"},
            file,
            user,
            mockCourseModel as any,
            mockAssignmentModel as any,
            mockFileModel as any,
            mockUploadFile,
            mockGenerateURL
        )

        expect(result.status).toBe(401)
        expect(result.error).toBe("Not Authorized")
    })

    it("allows authorized course upload", async () => {
        mockCourseModel.findOne.mockResolvedValue({
            owner: {toString: () => "6960edaa5bfb62206ad7ee5d"},
            instructors: []
        })

        mockGenerateURL.mockResolvedValue("SIGNED_URL")

        const result = await handleContentUpload(
            {course: "c1", type: "course"},
            file,
            user,
            mockCourseModel as any,
            mockAssignmentModel as any,
            mockFileModel as any,
            mockUploadFile,
            mockGenerateURL
        )

        expect(mockUploadFile).toHaveBeenCalledOnce()
        expect(result.status).toBe(200)
        expect(result.data.url).toBe("SIGNED_URL")
    })

    it("rejects duplicate submissions", async () => {
        mockCourseModel.findOne.mockResolvedValue({
            students: ["user1"]
        })

        mockFileModel.findOne.mockResolvedValue({_id: "existing"})

        const result = await handleContentUpload(
            {
                course: "c1",
                type: "submission",
                assignment: "a1"
            },
            file,
            user,
            mockCourseModel as any,
            mockAssignmentModel as any,
            mockFileModel as any,
            mockUploadFile,
            mockGenerateURL
        )

        expect(result.status).toBe(400)
        expect(result.error).toBe("Already Submitted")
    })

    it("uploads valid assignment submission", async () => {
        mockCourseModel.findOne.mockResolvedValue({
            students: ["user1"]
        })

        mockFileModel.findOne.mockResolvedValue(null)
        mockGenerateURL.mockResolvedValue("SIGNED_URL")

        const result = await handleContentUpload(
            {
                course: "c1",
                type: "submission",
                assignment: "a1"
            },
            file,
            user,
            mockCourseModel as any,
            mockAssignmentModel as any,
            mockFileModel as any,
            mockUploadFile,
            mockGenerateURL
        )

        expect(result.status).toBe(200)
        expect(result.data.url).toBe("SIGNED_URL")
    })

    
    // getContent
    

    it("returns 404 if file not found", async () => {
        mockFileModel.findOne.mockResolvedValue(null)

        const result = await getContent(
            "file1",
            mockFileModel as any,
            mockGenerateURL
        )

        expect(result.status).toBe(404)
        expect(result.error).toBe("File not found")
    })

    it("returns signed URL for valid file", async () => {
        mockFileModel.findOne.mockResolvedValue({
            key: "path/to/file"
        })

        mockGenerateURL.mockResolvedValue("SIGNED_URL")

        const result = await getContent(
            "file1",
            mockFileModel as any,
            mockGenerateURL
        )

        expect(result.status).toBe(200)
        expect(result.data.url).toBe("SIGNED_URL")
    })
})
