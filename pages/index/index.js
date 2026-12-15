var DEFAULT_PLATFORM = "rednote";
var MAX_IMAGE_COUNT = 9;
var IMAGE_PROCESS_CONCURRENCY = 3;

var platformOptions = [
  { id: "rednote", logo: "/assets/logos/xiaohongshu.png", shortName: "小红书" },
  { id: "douyin", logo: "/assets/logos/douyin.png", shortName: "抖音" },
  { id: "moments", logo: "/assets/logos/wechat.png", shortName: "朋友圈" }
];

var platformSettings = {
  rednote: {
    logo: "/assets/logos/xiaohongshu.png",
    shortName: "小红书",
    heroTitle: "小红书文案工作台",
    previewTitle: "笔记预览",
    materialLabel: "卖点",
    hookLabel: "开头",
    bodyLabel: "正文",
    tagPrefix: "#",
    topicPlaceholder: "比如：油皮夏天通勤防晒",
    materialPlaceholder: "肤感、成分、价格、使用场景、真实体验",
    audiencePlaceholder: "学生党、职场新人",
    keywordPlaceholder: "清爽、平价、通勤",
    extrasPlaceholder: "禁用词、品牌口吻、价格活动、必须出现的信息",
    defaultTone: "真诚",
    defaultScene: "种草",
    toneOptions: ["真诚", "生活化", "治愈", "高级", "幽默", "干货", "冲动下单"],
    sceneOptions: ["种草", "探店", "好物分享", "经验教程", "新品发布", "活动促销"]
  },
  douyin: {
    logo: "/assets/logos/douyin.png",
    shortName: "抖音",
    heroTitle: "抖音 Vlog 文案工作台",
    previewTitle: "脚本预览",
    materialLabel: "素材",
    hookLabel: "前 3 秒",
    bodyLabel: "脚本",
    tagPrefix: "#",
    topicPlaceholder: "比如：周末一个人的松弛感日常",
    materialPlaceholder: "已有画面或可拍场景、人物、已确认的产品信息；请区分已有素材和计划补拍",
    audiencePlaceholder: "上班族、学生党、宝妈",
    keywordPlaceholder: "日常、松弛感、治愈",
    extrasPlaceholder: "口播风格、镜头顺序、结尾引导、不能出现的信息",
    defaultTone: "自然口播",
    defaultScene: "日常 Vlog",
    toneOptions: ["自然口播", "轻松", "治愈", "幽默", "电影感", "真实", "种草"],
    sceneOptions: ["日常 Vlog", "探店 Vlog", "好物口播", "生活记录", "旅行碎片", "变美记录"]
  },
  moments: {
    logo: "/assets/logos/wechat.png",
    shortName: "朋友圈",
    heroTitle: "朋友圈文案工作台",
    previewTitle: "朋友圈预览",
    materialLabel: "想表达",
    hookLabel: "首句",
    bodyLabel: "正文",
    tagPrefix: "",
    topicPlaceholder: "比如：最近状态变好了",
    materialPlaceholder: "发生了什么、想表达的情绪、是否要低调一点",
    audiencePlaceholder: "朋友、客户、同事、家人",
    keywordPlaceholder: "松弛、开心、记录",
    extrasPlaceholder: "不要太营销、不要太矫情、是否带活动信息",
    defaultTone: "自然",
    defaultScene: "日常分享",
    toneOptions: ["自然", "松弛", "温柔", "幽默", "高级", "真诚", "克制"],
    sceneOptions: ["日常分享", "好物安利", "生活感悟", "活动通知", "旅行记录", "喜报分享"]
  }
};

var defaultForm = {
  platform: DEFAULT_PLATFORM,
  topic: "",
  audience: "",
  sellingPoints: "",
  keywords: "",
  tone: platformSettings[DEFAULT_PLATFORM].defaultTone,
  scene: platformSettings[DEFAULT_PLATFORM].defaultScene,
  length: "中等",
  videoDuration: "30秒",
  contentGoal: "记录生活",
  extras: ""
};

var presetOptions = [
  {
    id: "rednote-beauty",
    platform: "rednote",
    title: "美妆护肤",
    meta: "肤感 成分",
    form: {
      topic: "油皮夏天通勤防晒",
      audience: "学生党、职场新人",
      sellingPoints: "清爽不闷、成膜快、通勤补涂方便、价格友好",
      keywords: "清爽、通勤、平价",
      tone: "真诚",
      scene: "种草",
      length: "中等",
      extras: ""
    }
  },
  {
    id: "rednote-shop",
    platform: "rednote",
    title: "探店笔记",
    meta: "环境 菜品",
    form: {
      topic: "周末适合拍照的宝藏小店",
      audience: "闺蜜聚会、情侣约会",
      sellingPoints: "出片角落多、菜品稳定、服务舒服、人均适中",
      keywords: "周末、拍照、约会",
      tone: "生活化",
      scene: "探店",
      length: "中等",
      extras: ""
    }
  },
  {
    id: "rednote-tutorial",
    platform: "rednote",
    title: "经验教程",
    meta: "步骤 干货",
    form: {
      topic: "新手快速整理小红书选题库",
      audience: "刚开始做账号的新手",
      sellingPoints: "选题分类、标题拆解、素材沉淀、复盘方法",
      keywords: "新手、效率、选题",
      tone: "干货",
      scene: "经验教程",
      length: "长",
      extras: ""
    }
  },
  {
    id: "douyin-daily",
    platform: "douyin",
    title: "日常 Vlog",
    meta: "口播 分镜",
    form: {
      topic: "下班后一个人的松弛感晚餐",
      audience: "上班族、独居人群",
      sellingPoints: "地铁回家、简单做饭、收拾房间、低成本治愈感",
      keywords: "下班、独居、松弛感",
      tone: "自然口播",
      scene: "日常 Vlog",
      videoDuration: "30秒",
      contentGoal: "记录生活",
      length: "中等",
      extras: "镜头不要太复杂，适合手机随手拍"
    }
  },
  {
    id: "douyin-shop",
    platform: "douyin",
    title: "探店 Vlog",
    meta: "镜头 节奏",
    form: {
      topic: "周末发现一家适合约会的小店",
      audience: "情侣、闺蜜、周末出门人群",
      sellingPoints: "门头好看、菜品稳定、环境安静、适合拍照",
      keywords: "探店、约会、周末",
      tone: "轻松",
      scene: "探店 Vlog",
      videoDuration: "30秒",
      contentGoal: "吸引评论",
      length: "短",
      extras: "结尾引导评论区问店名"
    }
  },
  {
    id: "douyin-product",
    platform: "douyin",
    title: "好物口播",
    meta: "开场 转化",
    form: {
      topic: "夏天通勤包里离不开的小物",
      audience: "职场女生、通勤人群",
      sellingPoints: "轻便、实用、补妆方便、价格友好",
      keywords: "通勤包、夏天、实用",
      tone: "种草",
      scene: "好物口播",
      videoDuration: "30秒",
      contentGoal: "介绍产品",
      length: "中等",
      extras: "不要太硬广"
    }
  },
  {
    id: "moments-life",
    platform: "moments",
    title: "日常分享",
    meta: "自然 记录",
    form: {
      topic: "最近把生活慢慢过顺了",
      audience: "朋友、同事",
      sellingPoints: "早睡、做饭、运动、工作节奏稳定，想低调记录一下",
      keywords: "最近、生活、松弛",
      tone: "松弛",
      scene: "日常分享",
      length: "短",
      extras: "不要太鸡汤"
    }
  },
  {
    id: "moments-product",
    platform: "moments",
    title: "好物安利",
    meta: "克制 种草",
    form: {
      topic: "最近用到一个很顺手的小东西",
      audience: "朋友、客户",
      sellingPoints: "实用、不贵、使用频率高、适合送人",
      keywords: "实用、顺手、推荐",
      tone: "自然",
      scene: "好物安利",
      length: "中等",
      extras: "不要像广告"
    }
  },
  {
    id: "moments-event",
    platform: "moments",
    title: "活动通知",
    meta: "清楚 体面",
    form: {
      topic: "周末小范围新品体验活动",
      audience: "老客户、朋友",
      sellingPoints: "名额有限、体验轻松、有伴手礼、适合顺路来看看",
      keywords: "周末、新品、体验",
      tone: "克制",
      scene: "活动通知",
      length: "中等",
      extras: "语气体面，不要压迫感"
    }
  }
];

Page({
  data: {
    form: cloneForm(defaultForm),
    platformOptions: platformOptions,
    visiblePresets: getPresets(DEFAULT_PLATFORM),
    activePlatform: DEFAULT_PLATFORM,
    activePreset: "",
    currentPlatform: platformSettings[DEFAULT_PLATFORM],
    tagPrefix: platformSettings[DEFAULT_PLATFORM].tagPrefix,
    toneOptions: platformSettings[DEFAULT_PLATFORM].toneOptions,
    sceneOptions: platformSettings[DEFAULT_PLATFORM].sceneOptions,
    lengthOptions: ["短", "中等", "长"],
    videoDurationOptions: ["15秒", "30秒", "60秒"],
    contentGoalOptions: ["记录生活", "吸引评论", "介绍产品", "分享方法"],
    result: null,
    previousResult: null,
    latestResult: null,
    viewedVersion: "latest",
    revisionInstruction: "",
    lastRevisionInstruction: "",
    error: "",
    loading: false,
    images: [],
    imageCount: 0,
    maxImageCount: MAX_IMAGE_COUNT,
    imageLoading: false,
    saveRecord: false,
    recordStatusText: "",
    loadingHint: "",
    resultStale: false,
    resultStaleText: "",
    viewMode: "create",
    advancedOpen: false,
    imageBrief: "",
    imageSignature: "",
    historyRecords: [],
    historyLoading: false,
    historyLoaded: false,
    historyError: "",
    historyDeletingId: ""
  },

  onLoad: function () {
    this.platformDrafts = {};
    this.pageAlive = true;
    this.imageTaskId = 0;
    this.uploadSession = null;
    this.uploadSessionLoading = false;
    this.uploadSessionWaiters = [];
  },

  onUnload: function () {
    this.pageAlive = false;
    this.imageTaskId += 1;

    // The cloud function may still be reading these files. Expired sessions are
    // removed by CleanupGenerationData, so keep them alive while generating.
    if (!this.data.loading) {
      this.cleanupImageFiles(this.data.images || []);
    }
  },

  switchWorkspaceView: function (event) {
    var viewMode = event.currentTarget.dataset.view;

    if (viewMode !== "create" && viewMode !== "preview" && viewMode !== "history") {
      return;
    }

    this.setData({
      viewMode: viewMode
    });

    if (viewMode === "history") {
      this.loadHistory();
    }
  },

  showCreate: function () {
    this.setData({
      viewMode: "create"
    });
  },

  showHistory: function () {
    this.setData({
      viewMode: "history"
    });
    this.loadHistory();
  },

  toggleHistoryView: function () {
    if (this.data.viewMode === "history") {
      this.showCreate();
      return;
    }

    this.showHistory();
  },

  refreshHistory: function () {
    this.loadHistory(true);
  },

  loadHistory: function (force) {
    var self = this;

    if (this.data.historyLoading || (this.data.historyLoaded && !force)) {
      return;
    }

    this.setData({
      historyLoading: true,
      historyError: ""
    });

    wx.cloud.callFunction({
      name: "ManageGenerationRecords",
      data: {
        action: "list",
        limit: 20
      },
      success: function (response) {
        var payload = response.result || {};

        if (!self.pageAlive) {
          return;
        }

        if (!payload.ok) {
          self.setData({
            historyLoading: false,
            historyError: payload.message || "记录加载失败，请稍后重试"
          });
          return;
        }

        self.setData({
          historyRecords: formatHistoryRecords(payload.data || []),
          historyLoading: false,
          historyLoaded: true,
          historyError: ""
        });
      },
      fail: function () {
        if (!self.pageAlive) {
          return;
        }

        self.setData({
          historyLoading: false,
          historyError: "记录加载失败，请检查网络后重试"
        });
      }
    });
  },

  openHistoryRecord: function (event) {
    if (this.data.loading || this.data.imageLoading) return;
    var record = findHistoryRecord(this.data.historyRecords, event.currentTarget.dataset.id);
    var platform;
    var form;
    var images;

    if (!record) {
      return;
    }

    platform = platformSettings[record.platform] ? record.platform : DEFAULT_PLATFORM;
    form = mergeObjects(createPlatformForm(platform), record.input || {}, { platform: platform });
    images = (record.images || []).map(function (image) {
      return {
        path: image.fileID,
        fileID: image.fileID,
        mimeType: image.mimeType || "image/jpeg",
        saved: true
      };
    });

    this.uploadSession = null;
    this.platformDrafts = this.platformDrafts || {};
    this.platformDrafts[platform] = cloneForm(form);
    this.setData(mergeObjects({
      form: form,
      result: record.output,
      previousResult: record.revision ? record.revision.source : null,
      latestResult: record.output,
      viewedVersion: "latest",
      revisionInstruction: "",
      lastRevisionInstruction: record.revision ? record.revision.instruction : "",
      images: images,
      imageCount: images.length,
      activePreset: "",
      error: "",
      recordStatusText: "已从创作记录打开",
      resultStale: false,
      resultStaleText: "",
      imageBrief: record.imageBrief || "",
      imageSignature: buildImageSignature(images),
      viewMode: "preview"
    }, this.resolvePlatformState(platform, form)));
  },

  deleteHistoryRecord: function (event) {
    var self = this;
    var recordId = event.currentTarget.dataset.id;
    var record = findHistoryRecord(this.data.historyRecords, recordId);

    if (!record || this.data.historyDeletingId) {
      return;
    }

    wx.showModal({
      title: "删除这条创作记录？",
      content: "删除后无法恢复，未被其他记录使用的关联图片也会清理。",
      confirmText: "删除",
      confirmColor: "#d33a32",
      success: function (modal) {
        if (!modal.confirm) {
          return;
        }

        self.setData({ historyDeletingId: recordId });
        wx.cloud.callFunction({
          name: "ManageGenerationRecords",
          data: {
            action: "delete",
            recordId: recordId
          },
          success: function (response) {
            var payload = response.result || {};

            if (!self.pageAlive) {
              return;
            }

            if (!payload.ok) {
              self.setData({ historyDeletingId: "" });
              wx.showToast({ title: payload.message || "删除失败", icon: "none" });
              return;
            }

            self.setData({
              historyRecords: (self.data.historyRecords || []).filter(function (item) {
                return item.id !== recordId;
              }),
              historyDeletingId: ""
            });
            wx.showToast({ title: payload.message || "记录已删除", icon: "success" });
          },
          fail: function () {
            if (!self.pageAlive) {
              return;
            }

            self.setData({ historyDeletingId: "" });
            wx.showToast({ title: "删除失败，请稍后重试", icon: "none" });
          }
        });
      }
    });
  },

  toggleAdvanced: function () {
    this.setData({
      advancedOpen: !this.data.advancedOpen
    });
  },

  chooseImage: function () {
    var self = this;
    var currentCount = this.data.images.length;
    var remainCount = MAX_IMAGE_COUNT - currentCount;

    if (!wx.chooseMedia) {
      wx.showToast({
        title: "当前微信版本不支持选图",
        icon: "none"
      });
      return;
    }

    if (this.data.loading || this.data.imageLoading) {
      wx.showToast({
        title: this.data.loading ? "文案生成完成后再选图" : "图片还在处理",
        icon: "none"
      });
      return;
    }

    if (remainCount <= 0) {
      wx.showToast({
        title: "最多添加 9 张图",
        icon: "none"
      });
      return;
    }

    wx.chooseMedia({
      count: remainCount,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      sizeType: ["compressed"],
      success: function (response) {
        var files = response.tempFiles || [];
        var paths = [];
        var i;

        for (i = 0; i < files.length; i += 1) {
          if (files[i] && files[i].tempFilePath) {
            paths.push(files[i].tempFilePath);
          }
        }

        if (paths.length) {
          self.prepareImages(paths);
        }
      }
    });
  },

  prepareImages: function (filePaths) {
    var self = this;
    var nextImages = new Array(filePaths.length);
    var cursor = 0;
    var completed = 0;
    var targetCount = Math.min((this.data.images || []).length + filePaths.length, MAX_IMAGE_COUNT);
    var quality = resolveImageQuality(targetCount);
    var workerCount = Math.min(IMAGE_PROCESS_CONCURRENCY, filePaths.length);
    var workerIndex;
    var taskId = this.imageTaskId + 1;

    this.imageTaskId = taskId;

    this.setData({
      imageLoading: true
    });

    function finish() {
      if (!self.pageAlive || taskId !== self.imageTaskId) {
        self.cleanupImageFiles(nextImages.filter(Boolean));
        return;
      }

      var currentImages = self.data.images || [];
      var readyImages = nextImages.filter(function (image) {
        return !!image;
      });
      var mergedImages = currentImages.concat(readyImages).slice(0, MAX_IMAGE_COUNT);

      self.setData({
        images: mergedImages,
        imageCount: mergedImages.length,
        imageLoading: false,
        activePreset: "custom",
        resultStale: !!self.data.result,
        recordStatusText: "",
        imageBrief: "",
        imageSignature: "",
        resultStaleText: self.data.result ? "图片素材已经修改，当前预览仍是上一次结果" : ""
      });

      self.registerUploadSession(mergedImages);
    }

    function runWorker() {
      var currentIndex;

      if (cursor >= filePaths.length) {
        return;
      }

      currentIndex = cursor;
      cursor += 1;

      self.prepareImage(filePaths[currentIndex], quality, function (image) {
        if (!self.pageAlive || taskId !== self.imageTaskId) {
          self.cleanupImageFiles(image ? [image] : []);
          return;
        }

        nextImages[currentIndex] = image;
        completed += 1;

        if (completed >= filePaths.length) {
          finish();
          return;
        }

        runWorker();
      });
    }

    for (workerIndex = 0; workerIndex < workerCount; workerIndex += 1) {
      runWorker();
    }
  },

  prepareImage: function (filePath, quality, callback) {
    var self = this;

    if (wx.compressImage) {
      wx.compressImage({
        src: filePath,
        quality: quality,
        compressedWidth: 1280,
        compressedHeight: 1280,
        success: function (response) {
          self.uploadPreparedImage(response.tempFilePath || filePath, callback);
        },
        fail: function () {
          self.uploadPreparedImage(filePath, callback);
        }
      });
      return;
    }

    this.uploadPreparedImage(filePath, callback);
  },

  uploadPreparedImage: function (filePath, callback) {
    var self = this;
    var mimeType = inferMimeType(filePath);

    this.ensureUploadSession(function (session) {
      if (!self.pageAlive) {
        callback(null);
        return;
      }

      if (!session) {
        wx.showToast({
          title: "图片上传会话创建失败",
          icon: "none"
        });
        callback(null);
        return;
      }

      wx.cloud.uploadFile({
        cloudPath: buildTemporaryCloudPath(session.uploadPrefix, mimeType),
        filePath: filePath,
        success: function (response) {
          callback({
            path: filePath,
            fileID: response.fileID,
            mimeType: mimeType,
            saved: false
          });
        },
        fail: function () {
          wx.showToast({
            title: "有图片上传失败，已跳过",
            icon: "none"
          });
          callback(null);
        }
      });
    });
  },

  ensureUploadSession: function (done) {
    var self = this;

    if (this.uploadSession) {
      done(this.uploadSession);
      return;
    }

    this.uploadSessionWaiters = this.uploadSessionWaiters || [];
    this.uploadSessionWaiters.push(done);

    if (this.uploadSessionLoading) {
      return;
    }

    this.uploadSessionLoading = true;
    wx.cloud.callFunction({
      name: "CreateUploadSession",
      data: { action: "create" },
      success: function (response) {
        var result = response.result || {};

        self.flushUploadSessionWaiters(result.ok ? {
          sessionId: result.sessionId,
          uploadPrefix: result.uploadPrefix
        } : null);
      },
      fail: function () {
        self.flushUploadSessionWaiters(null);
      }
    });
  },

  flushUploadSessionWaiters: function (session) {
    var waiters = this.uploadSessionWaiters || [];
    var i;

    this.uploadSession = session || null;
    this.uploadSessionLoading = false;
    this.uploadSessionWaiters = [];

    for (i = 0; i < waiters.length; i += 1) {
      waiters[i](this.uploadSession);
    }
  },

  registerUploadSession: function (images) {
    var session = this.uploadSession;
    var fileIDs;

    if (!session || !session.sessionId) {
      return;
    }

    fileIDs = (images || []).map(function (image) {
      return image && image.fileID ? image.fileID : "";
    }).filter(Boolean);

    wx.cloud.callFunction({
      name: "CreateUploadSession",
      data: {
        action: "register",
        sessionId: session.sessionId,
        fileIDs: fileIDs
      }
    });
  },

  removeImage: function (event) {
    var self = this;
    var index = Number(event.currentTarget.dataset.index);
    var images = (this.data.images || []).slice();
    var removedImage;

    if (index < 0 || index >= images.length) {
      return;
    }

    removedImage = images.splice(index, 1)[0];
    this.cleanupImageFiles(removedImage ? [removedImage] : []);

    this.setData({
      images: images,
      imageCount: images.length,
      activePreset: "custom",
      resultStale: !!this.data.result,
      recordStatusText: "",
      imageBrief: "",
      imageSignature: "",
      resultStaleText: this.data.result ? "图片素材已经修改，当前预览仍是上一次结果" : ""
    }, function () {
      self.registerUploadSession(images);
    });
  },

  toggleSaveRecord: function () {
    this.setData({
      saveRecord: !this.data.saveRecord
    });
  },

  selectPlatform: function (event) {
    var platform = event.currentTarget.dataset.platform;
    var nextForm;
    var currentPlatform = this.data.activePlatform;

    if (this.data.loading || this.data.imageLoading) {
      wx.showToast({
        title: this.data.loading ? "本次生成完成后再切换" : "图片处理完成后再切换",
        icon: "none"
      });
      return;
    }

    if (!platform || platform === this.data.activePlatform) {
      return;
    }

    this.platformDrafts = this.platformDrafts || {};
    this.platformDrafts[currentPlatform] = cloneForm(this.data.form);
    nextForm = this.platformDrafts[platform]
      ? cloneForm(this.platformDrafts[platform])
      : createPlatformForm(platform);

    this.setData(mergeObjects({
      form: nextForm
    }, this.resolvePlatformState(platform, nextForm), {
      activePreset: "",
      result: null,
      previousResult: null,
      latestResult: null,
      viewedVersion: "latest",
      revisionInstruction: "",
      lastRevisionInstruction: "",
      error: "",
      recordStatusText: "",
      loadingHint: "",
      resultStale: false,
      resultStaleText: "",
      viewMode: "create"
    }));
  },

  handleInput: function (event) {
    var key = event.currentTarget.dataset.key;
    var updates = {
      activePreset: "custom",
      resultStale: !!this.data.result,
      resultStaleText: this.data.result ? "需求已经修改，当前预览仍是上一次结果" : "",
      recordStatusText: ""
    };

    updates["form." + key] = event.detail.value;
    this.setData(updates);
  },

  selectOption: function (event) {
    var key = event.currentTarget.dataset.key;
    var value = event.currentTarget.dataset.value;
    var updates = {
      activePreset: "custom",
      resultStale: !!this.data.result,
      resultStaleText: this.data.result ? "创作设置已经修改，当前预览仍是上一次结果" : "",
      recordStatusText: ""
    };

    updates["form." + key] = value;
    this.setData(updates);
  },

  applyPreset: function (event) {
    var id = event.currentTarget.dataset.id;
    var preset = findPresetById(id);
    var form;

    if (this.data.loading || this.data.imageLoading) {
      return;
    }

    if (!preset) {
      return;
    }

    form = mergeObjects(
      createPlatformForm(preset.platform),
      preset.form,
      { platform: preset.platform }
    );

    this.setData(mergeObjects({
      form: form
    }, this.resolvePlatformState(preset.platform, form), {
      activePreset: id,
      result: null,
      previousResult: null,
      latestResult: null,
      viewedVersion: "latest",
      revisionInstruction: "",
      lastRevisionInstruction: "",
      error: "",
      resultStale: false,
      resultStaleText: "",
      recordStatusText: "",
      loadingHint: "",
      viewMode: "create"
    }));
  },

  resetForm: function () {
    var self = this;
    var form = this.data.form || {};
    var hasContent = !!(
      form.topic
      || form.sellingPoints
      || form.audience
      || form.keywords
      || form.extras
      || (this.data.images || []).length
      || this.data.result
    );

    if (this.data.loading || this.data.imageLoading) {
      if (this.data.imageLoading) {
        wx.showToast({
          title: "图片处理完成后再清空",
          icon: "none"
        });
      }
      return;
    }

    if (!hasContent) {
      this.performReset();
      return;
    }

    wx.showModal({
      title: "清空本次创作？",
      content: "已填写的内容和临时图片会被移除。",
      confirmText: "清空",
      confirmColor: "#d33a32",
      success: function (response) {
        if (response.confirm) {
          self.performReset();
        }
      }
    });
  },

  performReset: function () {
    var form = createPlatformForm(this.data.activePlatform);

    this.imageTaskId += 1;
    this.cleanupImageFiles(this.data.images || []);
    this.platformDrafts = this.platformDrafts || {};
    this.platformDrafts[this.data.activePlatform] = cloneForm(form);

    this.setData(mergeObjects({
      form: form
    }, {
      activePreset: "",
      result: null,
      error: "",
      images: [],
      previousResult: null,
      latestResult: null,
      viewedVersion: "latest",
      revisionInstruction: "",
      lastRevisionInstruction: "",
      imageCount: 0,
      imageLoading: false,
      recordStatusText: "",
      loadingHint: "",
      resultStale: false,
      resultStaleText: "",
      saveRecord: false,
      viewMode: "create",
      advancedOpen: false,
      imageBrief: "",
      imageSignature: ""
    }));
  },

  handleRevisionInput: function (event) {
    if (this.data.loading) return;
    this.setData({ revisionInstruction: event.detail.value });
  },

  switchResultVersion: function (event) {
    if (this.data.loading) return;
    var version = event.currentTarget.dataset.version;
    var result = version === "previous" ? this.data.previousResult : this.data.latestResult;
    if (result) this.setData({ result: result, viewedVersion: version });
  },

  reviseCopy: function () {
    if (this.data.loading || !this.data.result) return;
    var instruction = this.data.revisionInstruction.trim();
    if (!instruction) {
      wx.showToast({ title: "先填写具体修改意见", icon: "none" });
      return;
    }
    this.generateCopy({ revision: {
      instruction: instruction,
      source: cloneForm(this.data.result)
    } });
  },

  generateCopy: function (options) {
    var self = this;
    var form = cloneForm(this.data.form);
    var images = this.data.images || [];
    var formImages = [];
    var imageSignature = buildImageSignature(images);
    var i;

    // Tap events do not carry revision; only reviseCopy supplies a source snapshot.
    var revision = options && options.revision ? options.revision : null;
    if (revision) form.revision = revision;

    form.imageCount = images.length;
    form.saveRecord = !!this.data.saveRecord;
    form.consent = {
      granted: !!this.data.saveRecord,
      version: "2026-07-31",
      clientTime: Date.now()
    };

    if (this.data.loading) {
      return;
    }

    if (this.data.imageLoading) {
      wx.showToast({
        title: "图片还在处理",
        icon: "none"
      });
      return;
    }

    if (!form.topic.trim() && !form.sellingPoints.trim() && !images.length) {
      wx.showToast({
        title: "先填主题或上传图片",
        icon: "none"
      });
      return;
    }

    if (images.length && this.data.imageBrief && this.data.imageSignature === imageSignature) {
      form.imageBrief = this.data.imageBrief;
    }

    for (i = 0; i < images.length; i += 1) {
      if (images[i].fileID) {
        formImages.push({
          fileID: images[i].fileID,
          mimeType: images[i].mimeType
        });
      }
    }

    if (formImages.length) {
      form.images = formImages;
    }

    this.setData({
      loading: true,
      error: "",
      recordStatusText: "",
      loadingHint: revision ? "正在根据原稿和修改意见调整内容" : buildLoadingHint(images.length, form.length),
      resultStale: false,
      resultStaleText: "",
      viewMode: "preview"
    }, function () {
      self.scrollToResult();
    });

    wx.cloud.callFunction({
      name: "AiGenerate",
      data: { form: form },
      success: function (response) {
        var payload = response.result || {};
        var meta = payload.meta || {};

        if (!self.pageAlive) {
          return;
        }

        if (!payload.ok) {
          self.setData({
            error: payload.message || "生成失败",
            loading: false,
            loadingHint: "",
            resultStale: !!self.data.result,
            resultStaleText: self.data.result ? "本次生成失败，下面仍是上一次的结果" : ""
          });
          return;
        }

        var images = (self.data.images || []).map(function (image) {
          return mergeObjects(image, {
            saved: meta.recordSaved ? true : !!image.saved
          });
        });

        if (meta.recordSaved) {
          self.uploadSession = null;
        }

        self.setData({
          result: payload.data,
          latestResult: payload.data,
          previousResult: revision ? revision.source : null,
          viewedVersion: "latest",
          revisionInstruction: "",
          lastRevisionInstruction: revision ? revision.instruction : "",
          images: images,
          loading: false,
          loadingHint: "",
          resultStale: false,
          resultStaleText: "",
          imageBrief: meta.imageBrief || self.data.imageBrief || "",
          imageSignature: imageSignature,
          historyLoaded: meta.recordSaved ? false : self.data.historyLoaded,
          recordStatusText: self.data.saveRecord
            ? (meta.recordSaved ? "已保存到后台记录" : (meta.recordMessage || "文案已生成，后台记录未保存"))
            : ""
        }, function () {
          self.scrollToResult();
        });
      },
      fail: function (error) {
        if (!self.pageAlive) {
          return;
        }

        self.setData({
          error: error.message || "生成失败，请稍后再试",
          loading: false,
          loadingHint: "",
          viewMode: "preview",
          resultStale: !!self.data.result,
          resultStaleText: self.data.result ? "本次生成失败，下面仍是上一次的结果" : ""
        });
      }
    });
  },

  scrollToResult: function () {
    if (!wx.pageScrollTo) {
      return;
    }

    wx.nextTick(function () {
      wx.pageScrollTo({
        selector: "#resultPanel",
        duration: 320
      });
    });
  },

  cleanupImageFiles: function (images) {
    var fileList = (images || []).map(function (image) {
      return image && !image.saved ? image.fileID : "";
    }).filter(Boolean);

    if (!fileList.length || !wx.cloud || !wx.cloud.deleteFile) {
      return;
    }

    wx.cloud.deleteFile({
      fileList: fileList
    });
  },

  copyAll: function () {
    var result = this.data.result;

    if (!result) {
      return;
    }

    this.copyText(this.formatCopy(result), "已复制全部");
  },

  copyTitle: function () {
    var result = this.data.result;

    if (result) {
      this.copyText(result.title, "已复制标题");
    }
  },

  copyHook: function () {
    var result = this.data.result;

    if (result) {
      this.copyText(result.hook, "已复制开头");
    }
  },

  copyBody: function () {
    var result = this.data.result;

    if (result) {
      this.copyText(result.body, "已复制正文");
    }
  },

  copyTags: function () {
    var result = this.data.result;
    var rawTags = [];
    var tagPrefix = this.data.tagPrefix;
    var hashtags;
    var i;
    var value;

    if (!result) {
      return;
    }

    hashtags = result.hashtags || [];

    for (i = 0; i < hashtags.length; i += 1) {
      value = String(hashtags[i] || "").trim().replace(/^#+/, "");
      if (value) {
        rawTags.push(tagPrefix ? tagPrefix + value : value);
      }
    }

    this.copyText(rawTags.join(tagPrefix ? " " : " / "), "已复制话题");
  },

  copyText: function (text, title) {
    if (!text) {
      wx.showToast({
        title: "暂无可复制内容",
        icon: "none"
      });
      return;
    }

    wx.setClipboardData({
      data: text,
      success: function () {
        wx.showToast({
          title: title || "已复制",
          icon: "success"
        });
      }
    });
  },

  formatCopy: function (result) {
    var rawTags = [];
    var tagPrefix = this.data.tagPrefix;
    var hashtags = result.hashtags || [];
    var tags;
    var tagLine;
    var parts;
    var i;
    var value;

    for (i = 0; i < hashtags.length; i += 1) {
      value = String(hashtags[i] || "").trim().replace(/^#+/, "");
      if (value) {
        rawTags.push(tagPrefix ? tagPrefix + value : value);
      }
    }

    tags = rawTags.join(tagPrefix ? " " : " / ");
    tagLine = tags && !tagPrefix ? "关键词：" + tags : tags;
    parts = [result.title, result.hook, result.body, tagLine];

    return compactArray(parts).join("\n\n");
  },

  resolvePlatformState: function (platform, form) {
    var settings = platformSettings[platform] || platformSettings[DEFAULT_PLATFORM];

    return mergeObjects({
      activePlatform: platform,
      visiblePresets: getPresets(platform),
      currentPlatform: settings,
      tagPrefix: settings.tagPrefix,
      toneOptions: settings.toneOptions,
      sceneOptions: settings.sceneOptions
    });
  }
});

function createPlatformForm(platform) {
  var settings = platformSettings[platform] || platformSettings[DEFAULT_PLATFORM];

  return mergeObjects(cloneForm(defaultForm), {
    platform: platform,
    tone: settings.defaultTone,
    scene: settings.defaultScene
  });
}

function getPresets(platform) {
  var list = [];
  var i;
  var item;

  for (i = 0; i < presetOptions.length; i += 1) {
    item = presetOptions[i];
    if (item.platform === platform) {
      list.push(item);
    }
  }

  return list;
}

function findPresetById(id) {
  var i;

  for (i = 0; i < presetOptions.length; i += 1) {
    if (presetOptions[i].id === id) {
      return presetOptions[i];
    }
  }

  return null;
}

function cloneForm(form) {
  return mergeObjects({}, form);
}

function mergeObjects() {
  var output = {};
  var i;
  var source;
  var key;

  for (i = 0; i < arguments.length; i += 1) {
    source = arguments[i] || {};
    for (key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        output[key] = source[key];
      }
    }
  }

  return output;
}

function compactArray(list) {
  var output = [];
  var i;

  for (i = 0; i < list.length; i += 1) {
    if (list[i]) {
      output.push(list[i]);
    }
  }

  return output;
}

function resolveImageQuality(count) {
  if (count >= 8) {
    return 32;
  }

  if (count >= 5) {
    return 38;
  }

  if (count >= 3) {
    return 44;
  }

  return 52;
}

function buildLoadingHint(imageCount, length) {
  if (imageCount >= 6) {
    return "正在启用多图快速识别，9 宫格会稍慢一些";
  }

  if (imageCount > 0) {
    return "正在分析图片并生成文案";
  }

  if (length === "长") {
    return "正在生成长文案结构";
  }

  return "正在生成文案";
}

function formatHistoryRecords(records) {
  return (records || []).map(function (record) {
    var platform = platformSettings[record.platform] ? record.platform : DEFAULT_PLATFORM;
    var output = record.output || {};

    return mergeObjects(record, {
      platform: platform,
      platformName: platformSettings[platform].shortName,
      platformLogo: platformSettings[platform].logo,
      createdAtText: formatHistoryDate(record.createdAt),
      imageCount: (record.images || []).length,
      output: {
        title: output.title || "未命名文案",
        alternatives: output.alternatives || [],
        hook: output.hook || "",
        body: output.body || "",
        hashtags: output.hashtags || [],
        publishTips: output.publishTips || []
      }
    });
  });
}

function findHistoryRecord(records, id) {
  var list = records || [];
  var i;

  for (i = 0; i < list.length; i += 1) {
    if (list[i].id === id) {
      return list[i];
    }
  }

  return null;
}

function formatHistoryDate(timestamp) {
  var date = new Date(Number(timestamp) || 0);
  var now = new Date();
  var sameYear;
  var datePart;

  if (!date.getTime()) {
    return "时间未知";
  }

  sameYear = date.getFullYear() === now.getFullYear();
  datePart = sameYear
    ? (date.getMonth() + 1) + "月" + date.getDate() + "日"
    : date.getFullYear() + "年" + (date.getMonth() + 1) + "月" + date.getDate() + "日";

  return datePart + " " + padNumber(date.getHours()) + ":" + padNumber(date.getMinutes());
}

function buildTemporaryCloudPath(uploadPrefix, mimeType) {
  var now = new Date();
  var month = padNumber(now.getMonth() + 1);
  var day = padNumber(now.getDate());
  var random = Math.random().toString(36).slice(2, 8);

  return [
    String(uploadPrefix || "generation-inputs"),
    month,
    day,
    now.getTime() + "-" + random + "." + resolveImageExt(mimeType)
  ].join("/");
}

function buildImageSignature(images) {
  return (images || []).map(function (image) {
    return image && image.fileID ? image.fileID : "";
  }).filter(Boolean).join("|");
}

function resolveImageExt(mimeType) {
  if (/png/i.test(mimeType)) {
    return "png";
  }

  if (/webp/i.test(mimeType)) {
    return "webp";
  }

  return "jpg";
}

function padNumber(value) {
  value = String(value);
  return value.length < 2 ? "0" + value : value;
}

function inferMimeType(filePath) {
  var path = String(filePath || "").toLowerCase();

  if (path.indexOf(".png") > -1) {
    return "image/png";
  }

  if (path.indexOf(".webp") > -1) {
    return "image/webp";
  }

  return "image/jpeg";
}
