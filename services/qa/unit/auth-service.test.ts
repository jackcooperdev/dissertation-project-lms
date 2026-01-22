//@ts-ignore
import { describe, it, expect, vi, beforeEach } from "vitest"

import {
  grabUsersFromExternal,
  localSignup,
  exchangeToken,
  refreshToken
} from "@auth/oauth"


const mockUserModel = {
  findOne: vi.fn()
}

const mockCourseModel = {
  findOne: vi.fn()
}

const mockOAuthTrans = {
  findOne: vi.fn()
}

const mockCreateUser = vi.fn()
const mockCreateTokens = vi.fn()
const mockRefreshTokens = vi.fn()



describe("Auth Service Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })



  it("returns user info for each external user id", async () => {
    mockUserModel.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: "1", name: "Jack" })
    })

    const result = await grabUsersFromExternal(
      ["1", "2"],
      mockUserModel as any
    )

    expect(mockUserModel.findOne).toHaveBeenCalledTimes(2)
    expect(result).toEqual([
      { _id: "1", name: "Jack" },
      { _id: "1", name: "Jack" }
    ])
  })



  it("creates a user and returns tokens", async () => {
    const fakeUser = {
      id: "u1",
      _id: "u1",
      username: "jack"
    }

    mockCreateUser.mockResolvedValue(fakeUser)

    mockCreateTokens.mockResolvedValue({
      token: "ACCESS",
      refresh_token: "REFRESH",
      userRole: "student"
    })

    mockCourseModel.findOne.mockResolvedValue({
      students: [],
      save: vi.fn()
    })

    const result = await localSignup(
      {
        username: "jack",
        name: "Jack",
        email: "jack@test.com",
        password: "pass"
      },
      {},
      mockCreateUser,
      mockCreateTokens,
      mockCourseModel as any
    )

    expect(mockCreateUser).toHaveBeenCalled()
    expect(mockCreateTokens).toHaveBeenCalled()
    expect(result.success).toBe(true)
    expect(result.access_token).toBe("ACCESS")
  })

  it("auto-joins course if autoJoin is set", async () => {
    const fakeUser = {
      id: "u1",
      _id: "u1",
      username: "jack"
    }

    const fakeCourse = {
      students: [],
      save: vi.fn()
    }

    mockCreateUser.mockResolvedValue(fakeUser)
    mockCreateTokens.mockResolvedValue({
      token: "ACCESS",
      refresh_token: "REFRESH",
      userRole: "student"
    })

    mockCourseModel.findOne.mockResolvedValue(fakeCourse)

    await localSignup(
      {
        username: "jack",
        name: "Jack",
        email: "jack@test.com",
        password: "pass"
      },
      { autoJoin: "COURSE1" },
      mockCreateUser,
      mockCreateTokens,
      mockCourseModel as any
    )

    expect(fakeCourse.students).toContain("u1")
    expect(fakeCourse.save).toHaveBeenCalled()
  })



  it("rejects invalid authorization code", async () => {
    mockOAuthTrans.findOne.mockResolvedValue(null)

    const result = await exchangeToken(
      {
        code: "BAD",
        redirect_uri: "http://test",
        code_verifier: "abc"
      },
      mockOAuthTrans as any,
      mockUserModel as any,
      mockCreateTokens
    )

    expect(result.error).toBe("invalid_grant")
    expect(result.status).toBe(400)
  })

  it("rejects redirect_uri mismatch", async () => {
    mockOAuthTrans.findOne.mockResolvedValue({
      redirectUri: "http://wrong",
      codeChallenge: "hash",
      userId: "1",
      scope: "admin"
    })

    const result = await exchangeToken(
      {
        code: "OK",
        redirect_uri: "http://test",
        code_verifier: "abc"
      },
      mockOAuthTrans as any,
      mockUserModel as any,
      mockCreateTokens
    )

    expect(result.error).toBe("redirect_uri_mismatch")
  })

  it("rejects invalid PKCE verifier", async () => {
    mockOAuthTrans.findOne.mockResolvedValue({
      redirectUri: "http://test",
      codeChallenge: "WRONG_HASH",
      userId: "1",
      scope: "admin"
    })

    const result = await exchangeToken(
      {
        code: "OK",
        redirect_uri: "http://test",
        code_verifier: "real_verifier"
      },
      mockOAuthTrans as any,
      mockUserModel as any,
      mockCreateTokens
    )

    expect(result.error).toBe("invalid_grant")
  })

  it("returns tokens on successful exchange", async () => {
    mockOAuthTrans.findOne.mockResolvedValue({
      redirectUri: "http://test",
      codeChallenge: require("crypto")
        .createHash("sha256")
        .update("verifier")
        .digest("base64url"),
      userId: "1",
      scope: "admin"
    })

    mockUserModel.findOne.mockResolvedValue({
      id: "1",
      _id: "1",
      username: "jack"
    })

    mockCreateTokens.mockResolvedValue({
      token: "ACCESS",
      refresh_token: "REFRESH",
      userRole: "admin"
    })

    const result = await exchangeToken(
      {
        code: "OK",
        redirect_uri: "http://test",
        code_verifier: "verifier"
      },
      mockOAuthTrans as any,
      mockUserModel as any,
      mockCreateTokens
    )

    expect(result.success).toBe(true)
    expect(result.access_token).toBe("ACCESS")
  })


  it("rejects missing refresh token", async () => {
    const result = await refreshToken({}, mockRefreshTokens)

    expect(result.error).toBe("Refresh Failed")
    expect(result.status).toBe(401)
  })

  it("returns new tokens when refresh token is valid", async () => {
    mockRefreshTokens.mockResolvedValue({
      token: "NEW_ACCESS",
      refreshToken: "NEW_REFRESH"
    })

    const result = await refreshToken(
      { refresh_token: "OLD_REFRESH" },
      mockRefreshTokens
    )

    expect(result.access_token).toBe("NEW_ACCESS")
    expect(result.refresh_token).toBe("NEW_REFRESH")
  })
})
