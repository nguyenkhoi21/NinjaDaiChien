SVRCMD.CrossPlayer3v3ArenaInfo = "CrossPlayer3v3ArenaInfo";
SVRCMD.CrossMatch3v3ArenaFighters = "CrossMatch3v3ArenaFighters";
SVRCMD.Cross3v3ArenaFightHistoryInfo = "Cross3v3ArenaFightHistoryInfo";
SVRCMD.Cross3v3ArenaFight = "Cross3v3ArenaFight";
SVRCMD.CrossSet3v3ArenaLineup = "CrossSet3v3ArenaLineup";
SVRCMD.Cross3v3ArenaFightHistory = "Cross3v3ArenaFightHistory";
SVRCMD.Cross3v3ArenaAllRankInfo = "Cross3v3ArenaAllRankInfo";
SVRCMD.Cross3v3ArenaRank = "Cross3v3ArenaRank";
SVRCMD.Cross3v3ArenaInfo = "Cross3v3ArenaInfo";
SVRCMD.CrossClear3v3ArenaFightCD = "CrossClear3v3ArenaFightCD";
EventConst.updateCross3v3Def = "updateCross3v3Def";
/**
 * Created by Administrator on 2014/12/10.
 */

var Cross3v3ChallengeItemRender = cc.Layer.extend({

    _obj : null,
    _myDataInfo : null,

    ctor : function(obj, myDataInfo) {
        this._super();
        this._obj = obj;
        this._myDataInfo = myDataInfo;

        if(!this._obj || !this._myDataInfo)
            return;

        this.init_bg();
    },

    init_bg : function() {
        var bg = NumUnit.initImage(0, 0, resPlist.pvp_foe_floor, this);
        this.setContentSize(cc.size(bg.width, bg.height));

        var foe_head = NumUnit.initImage(bg.width/2, bg.height - 65, gamePlayer.getIcon(this._obj.icon), bg);
        foe_head.scale = 0.75;
        var frame = gamePlayer.getFrame(this._obj.icon);
        var foe_frame = NumUnit.initButtonUI(frame, frame, this.onDetial, this);
        foe_frame.setPosition(foe_head.x, foe_head.y);
        foe_frame.tag = this._obj.fighter_id;
        foe_frame.scale = 0.75;
        bg.addChild(foe_frame);

        var name = this._obj.player_name;
        if(name.length <= 0)
            name = LANSTR.nonameteam;
        var foe_name = NumUnit.initLabel(foe_head.x, foe_head.y - 85, bg, 26, name);
        var level_floor = NumUnit.initImage(foe_head.x + 45, foe_head.y - 27, UiRes.team_level, bg, 1);
        var foe_level = NumUnit.initLabel(level_floor.width/2, level_floor.height/2, level_floor, 20, this._obj.player_lv);
        var img_rank = NumUnit.initImage(20, 140, resPlist.txt_rank, bg, 0,0);
        var img_power = NumUnit.initImage(img_rank.x, img_rank.y-35, resPlist.txt_fight_count, bg, 0,0);
        var foe_rank = NumUnit.initLabel(130, img_rank.y, bg, 26, this._obj.rank, null, null, 0,0,0);
        var foe_power = NumUnit.initLabel(foe_rank.x, foe_rank.y - 35, bg, 26, this._obj.fight_value, null, null, 0,0,0);
        var foe_btn = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, this.onPk, this);
        foe_btn.setPosition(foe_head.x, 45);
        bg.addChild(foe_btn);
        NumUnit.initLabelYellow(foe_btn.x, foe_btn.y, bg, Cache.languageConfig.PkFoeItemRender_challengeSize, LANSTR.PkFoeItemRender_tiaozhan);
    },

    // 挑战
    onPk:function() {
        cc.log("去挑战布阵");
        EventDispatcher.shared().addListener(SVRCMD.CrossPlayer3v3ArenaInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossPlayer3v3ArenaInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            var layer = new Cross3v3EmbattleView(data.data, this._obj.rank, this._myDataInfo);
            cc.director.getRunningScene().addChild(layer, 2);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossPlayer3v3ArenaInfo, [this._myDataInfo.arena_lv, this._obj.server_id, this._obj.fighter_id]);
    },

    // 敌方详细
    onDetial:function() {
        EventDispatcher.shared().addListener(SVRCMD.CrossPlayer3v3ArenaInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossPlayer3v3ArenaInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            var detial = new Cross3v3FoeDetial(data.data, this._obj);
            cc.director.getRunningScene().addChild(detial, 2);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossPlayer3v3ArenaInfo, [this._myDataInfo.arena_lv, this._obj.server_id, this._obj.fighter_id]);
    }
});

/**
 * Created by Administrator on 2014/12/8.
 *
 * "挑战界面"
 */
var Cross3v3ChallengeView = BaseLayer.extend({

    _bg : null,
    _data : null,       // 挑战对手组
    _myDataInfo : null,
    _foeItem : null,
    _foeData : null,

    ctor : function(data, myDataInfo) {
        this._super();
        this._data = data;
        this._myDataInfo = myDataInfo;
        this._foeItem = [];
        this._foeData = [];

        for(var i in this._data) {
            this._foeData.push(this._data[i]);
        }
        // 排序
        this._foeData.sort(function(foe_1,foe_2) {
            if(foe_1.rank < foe_2.rank) {
                return -1;
            } else {
                return 1;
            }
        });

        this.init_bg();
    },

    init_bg : function () {
        var bg = this._bg = NumUnit.initImage(WINSIZE.width/2, WINSIZE.height/2, ShadowRes.opponent_bg, this);
        NumUnit.initBtnClose(bg.x + bg.width/2 - 10, bg.y + bg.height/2 - 10, this, this.onClose);

        // 换一批
        var exchange_btn = new cc.MenuItemImage(UiRes.button_yellow_up, UiRes.button_yellow_down, this.toExchange, this);
        exchange_btn.setPosition(bg.x, bg.y - bg.height/2 + 60);
        NumUnit.initLabelYellow(exchange_btn.width/2, exchange_btn.height/2, exchange_btn, 24, LANSTR.ChallengeView_huanyipi);
        var menu_exchange = cc.Menu.create(exchange_btn);
        menu_exchange.setPosition(0,0);
        this.addChild(menu_exchange);

        this.updateFoeData();
    },

    // 换一批
    toExchange : function() {
        cc.log("换一批");
        EventDispatcher.shared().addListener(SVRCMD.CrossMatch3v3ArenaFighters, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossMatch3v3ArenaFighters);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            this._data = data.data;
            this._foeData = [];

            for(var i in this._data) {
                this._foeData.push(this._data[i]);
            }
            // 排序
            this._foeData.sort(function(foe_1,foe_2) {
                if(foe_1.rank < foe_2.rank) {
                    return -1;
                } else {
                    return 1;
                }
            });
            this.updateFoeData();
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossMatch3v3ArenaFighters, []);
    },

    // 更新 敌方数据
    updateFoeData : function () {
        for(var i = 0; i < 3; i++) {
            if(this._foeItem[i]) {
                this._foeItem[i].removeFromParent();
                this._foeItem[i] = null;
            }
            if(this._foeData[i]) {
                this._foeItem[i] = new Cross3v3ChallengeItemRender(this._foeData[i], this._myDataInfo);
                this._foeItem[i].setPosition(this._bg.x - 240 + i*240, this._bg.y + 40);
                this.addChild(this._foeItem[i]);
            }
        }
    },

    onExit : function () {
        this._foeItem = null;
        this._foeData = null;
        this._super();
    }
})
/**
 * Created by Administrator on 2014/12/9.
 *
 * "每场对战记录组"界面
 */
var Cross3v3NotesView = BaseLayer.extend({

    _bg : null,
    _data : null,

    ctor : function(data) {
        this._super();
        this._data = data;

        this.init_bg();
    },

    init_bg : function () {
        var bg = this._bg = NumUnit.initScale9Sprite(WINSIZE.width/2, WINSIZE.height/2, 940, 600, this, 2);
        NumUnit.initBtnClose(bg.x + bg.width/2 - 10, bg.y + bg.height/2 - 10, this, this.onClose);

        var atk_arr = [];
        var win_arr = [];
        var def_arr = [];
        var teamNumMax = 3
        for(var n = 0; n < teamNumMax; n++)
        {
            var index = n + 1
            if(this._data["is_atk_win_"+index] && this._data["is_atk_win_"+index] != 0 && this._data["is_atk_win_"+index] != 3)
            {
                var atk_hero = JSON.parse(this._data["atk_heros_"+index]);
                atk_arr.push(atk_hero);
                var def_hero = JSON.parse(this._data["def_heros_"+index]);
                def_arr.push(def_hero); 
                win_arr.push(this._data["is_atk_win_"+index])
            }
        }

        // for(var i = 0; i < win_arr.length; i++)
        // {
        //     var item = new Cross3v3NotesViewItemRender(i, this._data, atk_arr[i], def_arr[i], win_arr[i]);
        //     this.addChild(item);
        //     item.x = this._bg.x;
        //     item.y = bg.y + bg.height/2 - 20 - i*190;
        // }



        var scroll_W = this._bg.width - 20
        var itemH = 220
        var scroll_H = this._bg.height - 20;
        var tabgap = 5

        var all_itemH = (itemH + tabgap) * win_arr.length- tabgap  // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0.5))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        scrollView.setPosition(this._bg.width/2, this._bg.height/2);
        this._bg.addChild(scrollView);

        var x = scroll_W / 2
        var posy = all_itemH 

        for(var i = 0; i < win_arr.length; i++)
        {
            var item = new Cross3v3NotesViewItemRender(i, this._data, atk_arr[i], def_arr[i], win_arr[i]);
            item.x = x
            item.y = posy 
            posy = posy - tabgap - itemH
            scrollView.getInnerContainer().addChild(item)
        }

    },

    onExit : function() {
        if(this._bg)
            cc.eventManager.removeListeners(this._bg);
        this._super();
    }
});
/**
 * Created by Administrator on 2014/12/9.
 */

ccui.Layout.extend = cc.Class.extend;

var Cross3v3NotesViewItemRender = cc.Node.extend({

    _index : null,
    _data : null,
    _atk_obj : null,
    _def_obj : null,
    _is_win : null,

    ctor : function(index, data, atk_obj, def_obj, is_win) {
        this._super();

        this._index = index;
        this._data = data;
        this._atk_obj = atk_obj;
        this._def_obj = def_obj;
        this._is_win = is_win;
        this.init_bg();
    },

    init_bg : function () {
        var zs_left = NumUnit.initImage(-160, -20, UiRes.explain_zs, this);
        var zs_right = NumUnit.initImage(160, zs_left.y, UiRes.explain_zs, this);
        zs_right.scaleX = -1;
        var diString = cc.formatStr(LANSTR.NotesViewItemRender_di, (this._index+1));
        var title = NumUnit.initLabel(0, zs_left.y, this, 30, diString);

        // 进攻方
        var atk_bg = NumUnit.initImage(-240, -120, resPlist.pvp_group_bg, this);
        var atk_lvImg = NumUnit.initImage(atk_bg.x - 50, atk_bg.y + 40, UiRes.icon_lv, this);
        if(this._is_win == 1)
            NumUnit.initImage(atk_bg.x - atk_bg.width/2 + 20, -70, resPlist.pvp_icon_win, this);
        else
            NumUnit.initImage(atk_bg.x - atk_bg.width/2 + 20, -70, resPlist.pvp_icon_lose, this);

        NumUnit.initLabel(atk_lvImg.x + 30, atk_lvImg.y, this, 28, this._data.atk_lv, gameColor.gold, null, 0, 0, 0);
        var atk_name = this._data.atk_name;
        if(atk_name == "")
            atk_name = LANSTR.nonameteam;
        NumUnit.initLabel(atk_lvImg.x + 70, atk_lvImg.y, this, 24, atk_name, cc.color.WHITE, null, 0, 0, 0);

        for(var i = 0; i < this._atk_obj.length; i++) {
            var icon_id = Hero.getIconByHeroIdNQuality(this._atk_obj[i].hero_id, this._atk_obj[i].quality);
            var headImg = NumUnit.initImageTwo(atk_bg.x - 140 + 70*i, atk_bg.y - 20, "#head_" + icon_id + ".jpg", "#head_quality_" + this._atk_obj[i].quality + ".png", this);
            headImg.setScale(0.6);

            var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, headImg, 1);
            var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, this._atk_obj[i].lv);
            NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[this._atk_obj[i].beast], null, null,0,0,1,1);
        }

        // 防守方
        var def_bg = NumUnit.initImage(180, atk_bg.y, resPlist.pvp_group_bg, this);
        var def_lvImg = NumUnit.initImage(def_bg.x - 50, atk_lvImg.y, UiRes.icon_lv, this);
        if(this._is_win == 2)
            NumUnit.initImage(def_bg.x - def_bg.width/2 + 20, -70, resPlist.pvp_icon_win, this);
        else
            NumUnit.initImage(def_bg.x - def_bg.width/2 + 20, -70, resPlist.pvp_icon_lose, this);

        NumUnit.initLabel(def_lvImg.x + 30, def_lvImg.y, this, 28, this._data.def_lv, gameColor.gold, null, 0, 0, 0);
        var def_name = this._data.def_name;
        if(def_name == "")
            def_name = LANSTR.nonameteam;
        NumUnit.initLabel(def_lvImg.x + 70, def_lvImg.y, this, 24, def_name, cc.color.WHITE, null, 0, 0, 0);

        for(var i = 0; i < this._def_obj.length; i++) {
            var icon_id = Hero.getIconByHeroIdNQuality(this._def_obj[i].hero_id, this._def_obj[i].quality);
            var headImg = NumUnit.initImageTwo(atk_bg.x + 280 + 70*i, atk_bg.y - 20, "#head_" + icon_id + ".jpg", "#head_quality_" + this._def_obj[i].quality + ".png", this);
            headImg.setScale(0.6);

            var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, headImg, 1);
            var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, this._def_obj[i].lv);

            var hero = this._def_obj[i]
            if(hero.bagate_level && hero.bagate_level> 0){
                NumUnit.initImage(headImg.width-15, headImg.height-15, NumUnit.getBamenSprite(hero.bagate_level), headImg);
            }
            else{
                NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[hero.beast], null, null,0,0,1,1);
            }
        }

        NumUnit.initImage(-30, -130, resPlist.pvp_vs, this);

        var btn_video = NumUnit.initButtonUI(resPlist.pvp_button_video, resPlist.pvp_button_video, this.onVideo, this);
        btn_video.setPosition(410, - 110);
        this.addChild(btn_video);
    },

    onVideo : function() {
        cc.log("播放录像");
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaFightHistoryInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaFightHistoryInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            var datasource = getVideoBattleRecData(data.data.history.fight_data);
            if(datasource == ""){
                NumUnit.prompts(LANSTR.ERROR_REPLAYDATA);
                return;
            }

            var bm = BattleModle.getModleFromString(datasource.bm.split(","));

            bm.atk_name = this._data.atk_name;
            bm.atk_lv = this._data.atk_lv;
            bm.def_name = this._data.def_name;
            bm.def_lv = this._data.def_lv;
            var defGroup = bm.defenceGroup;
            var atkGroup = bm.attackGroup;

            // 被打 败，名次下降 or 被打 胜，名次不变
            bm.attackGroup = atkGroup;
            bm.defenceGroup = defGroup;
            var rpd = new ReplayData(bm);
            rpd.data = datasource;
            bm.replaydata = rpd;
            bm.result = rpd.data.result;

            if(!Netty.isHistoryAttacker(this._data)) {
                bm.isAttackAvatar = false;
            }

            bm.resetForReplay();

            //跳转至战斗场景并播放录像
            cc.log("开始播放录像");

            var bg = "res/background/bg_1001.jpg";
            var resources = NumUnit.prepareLoadingRes([bm]);
            resources = resources.concat(res_fight);
            resources = resources.concat([bg]);
            Loading.loadRes(resources, function () {
                var rs = new ReplayScene();
                rs.setReplayData(bg,bm,false);
                cc.director.runScene(rs);
            });

        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaFightHistoryInfo, [this._data.id, (this._index+1)]);
    }
});

/**
 * Created by Administrator on 2014/12/8.
 */
ccui.Layout.extend = cc.Class.extend;

var Cross3v3DefendItemRender = ccui.Layout.extend({

    _index : null,
    _def_id_arr : null,
    _def_arr : null,

    ctor : function(index, def_id_arr) {
        this._super();
        this._index = index;
        this._def_id_arr = def_id_arr;
        this._def_arr = [];

        for(var i in this._def_id_arr) {
            for(var u in gamePlayer.getHeros) {
                if(this._def_id_arr[i] == gamePlayer.getHeros[u].config.id)
                    this._def_arr.push(gamePlayer.getHeros[u]);
            }
        }

        // 排序
        this._def_arr.sort(function(a, b){
            if(Config.skill[a.config.id].getValByKey("target_point") > Config.skill[b.config.id].getValByKey("target_point")){
                return -1;
            }else if(Config.skill[a.config.id].getValByKey("target_point") < Config.skill[b.config.id].getValByKey("target_point")){
                return 1;
            }else{
                return b.config.id - a.config.id;
            }
        });

        this.init_bg();
    },

    init_bg : function() {
        var bg = NumUnit.initImage(0, 0, ShadowRes.shadow_defend_floor, this);
        var bg = NumUnit.initImage(bg.width/2, bg.height / 2, ShadowRes.shadow_defend_floor, bg);

        var str = ShadowRes["tean_" + (this._index + 1)]
        NumUnit.initImage(54, bg.height / 2, str, bg);

        if(this._def_arr) {
            for(var i = 0; i < this._def_arr.length; i++) {
                var icon_id = Hero.getHeroAwakenIconId(this._def_arr[i]);
                var headImg = NumUnit.initImageTwo(-120 + 81*i, 0, "#head_" + icon_id + ".jpg", "#head_quality_" + this._def_arr[i].quality.quality + ".png", this, 0,0.5,0.5);
                headImg.setScale(0.7);
            }
        }
    }
});


/**
 * Created by Administrator on 2014/12/12.
 *
 * "布阵攻击阵容"界面
 */
var Cross3v3EmbattleView = BaseLayer.extend({

    _npcData : null,        // 对手信息
    _npcRank : null,        // 对手排名
    _myDataInfo : null,
    _def_id_arr : null,     // 三组防守阵容Id
    size : null,
    bg : null,
    army_bg : null,
    _select : 0,            // 当前选中页签
    sprite_select : null,   // 页签选中时，加一层图在上面

    hero_arr : null,        // 所获得的hero(根据页签变化)
    scrollView : null,      // 所有忍者列表
    armyScrollView : null,  // 准备战斗队伍列表
    gap : 30,               // 滚动条各元素间距

    army_arr_1 : [],      // 准备战斗队伍一队
    army_arr_2 : [],      // 准备战斗队伍二队
    army_arr_3 : [],    // 准备战斗队伍三队
    army_arr_4 : [],    // 准备战斗队伍四队
    army_arr_5 : [],    // 准备战斗队伍五队
    army_arr_6 : [],    // 准备战斗队伍六队
    army_arr_7 : [],    // 准备战斗队伍七队

    army_index_1 : 0,     // 已进一队战斗队伍的个数
    army_index_2 : 0,     // 已进二队战斗队伍的个数
    army_index_3 : 0,   // 已进三队战斗队伍的个数
    army_index_4 : 0,     // 已进一队战斗队伍的个数
    army_index_5 : 0,     // 已进二队战斗队伍的个数
    army_index_6 : 0,   // 已进三队战斗队伍的个数
    army_index_7 : 0,   // 已进三队战斗队伍的个数



    // 按钮文字
    _team_1 : null,       // 1队
    _team_2 : null,       // 2队
    _team_3 : null,     // 3队
    _team_4 : null,       // 1队
    _team_5 : null,       // 2队
    _team_6 : null,     // 3队
    _team_7 : null,     // 3队


    _team_floor_1 : null,
    _team_floor_2 : null,
    _team_floor_3 : null,
    _team_floor_4 : null,
    _team_floor_5 : null,
    _team_floor_6 : null,
    _team_floor_7 : null,
    _select_team : 0,       // 当前选中队伍

    _next_btn : null,       // 下一步按钮
    _next_btn_txt : null,   // 下一步按钮上文字

    // 对方阵容队伍图片
    _def_bg : null,
    _team_one_img : null,   // 1队
    // _team_2_img : null,   // 2队
    // _team_3_img : null, // 3队

    _allPower : null,       // 总战斗力

    _teamNum : 5,

    tabName:[],

    ctor : function(npcData, npcRank, myDataInfo) {
        this._super();

        this.size = cc.director.getWinSize();

        this.tabName.push(LANSTR.FightEmbattleView_tabName01);
        this.tabName.push(LANSTR.FightEmbattleView_tabName02);
        this.tabName.push(LANSTR.FightEmbattleView_tabName03);
        this.tabName.push(LANSTR.FightEmbattleView_tabName04);

        this._teamNum = npcData.team_num

        this._npcData = npcData;
        this._npcRank = npcRank;
        this._myDataInfo = myDataInfo;
        //this._def_id_arr = def_id_arr;

        this.army_arr_1 = [];
        this.army_arr_2 = [];
        this.army_arr_3 = [];
        this.army_arr_4 = [];
        this.army_arr_5 = [];
        this.army_arr_6 = [];
        this.army_arr_7 = [];

        // 初始化进攻队伍

        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            if((this._myDataInfo.rank["atk_heros_" + index] || "").length > 0)
            {
                var arr = this._myDataInfo.rank["atk_heros_" + index].split(",");
                for(var i in arr) {
                    var id = Number(arr[i]);
                    for(var j in gamePlayer.getHeros) {
                        if(id == gamePlayer.getHeros[j].id)
                            this["army_arr_"+index].push(gamePlayer.getHeros[j]);
                    }
                }
            }
        }

        for(var i = 0; i < this._teamNum; i++)
        {
            var index = i + 1
            if(this["army_arr_"+index].length > 5)
                this["army_arr_"+index]= [];
            this["army_index_" + index] = this["army_arr_"+index].length;
        }

        this.init_bg();
        gamePlayer.updateHerosSort();

        this.initNinja();   // 按类型显示忍者
        this.updateArmy();  // 战斗队伍

        EventDispatcher.shared().addListener(EventConst.chooseHero, function(cmd, data){
            this.onChooseHero(data[0]);
        }, this);
    },

    init_bg : function() {
        this.bg = cc.Sprite.create(MapRes.board_fight_choose);
        this.bg.anchorX = 0.5;
        this.bg.anchorY = 0.5;
        this.bg.x = WINSIZE.width/2 - 30;
        this.bg.y = WINSIZE.height/2 + 80;
        this.addChild(this.bg);

        // 回退按钮
        NumUnit.initBtnBack(50, WINSIZE.height-50, this, this.onClose);

        // 准备作战忍者背景图
        this.army_bg = NumUnit.initImage(this.size.width/2 - 80, 40, MapRes.board_choosed, this);
        for(var j = 0; j < 5; j++) {
            var icon_bg = NumUnit.initImage(this.army_bg.x - 275 + j*137, 48, UiRes.kuang_ninja, this);
            icon_bg.setTag(1004 - j);
            NumUnit.initImage(icon_bg.x, 93, MapRes.board_choosed_frame, this);
        }

        // 页签
        var table_select = cc.Menu.create();
        for(var i = 0; i < MAPCONST.PK_EMBATTLE_TAB_NUM; i++)
        {
            var btn = new cc.MenuItemImage(resPlist.tap_up, resPlist.tap_up, this.onTableSelect, this);
            btn.anchorX = 1;
            btn.x = this.bg.x + this.bg.width/2 + btn.width - 38;
            btn.y = this.bg.y + this.bg.height/2 - 75 * i - 170;
            btn.tag = Hero.TROOP_ALL + i;
            NumUnit.initLabelBlack(btn.width - 30, btn.height / 2, btn, 28, this.tabName[i], null, null, 0, 0, 1);   // 页签上的文字
            table_select.addChild(btn);
        }
        table_select.setPosition(0,0);
        this.addChild(table_select, 0);

        // 选中页签时加一层假的覆盖其上
        this.sprite_select = cc.Sprite.create(resPlist.tap_down);
        this.sprite_select.anchorX = 1;
        this.sprite_select.x = btn.x;
        this.sprite_select.y = this.bg.y + this.bg.height / 2 - 75 * (this._select % 1000) - 170;
        // 页签上的文字
        this.sprite_select.txt = NumUnit.initLabelBlack(this.sprite_select.width - 30, this.sprite_select.height / 2, this.sprite_select, 28, this.tabName[0], gameColor.brown, null, 0, 0, 1);
        this.addChild(this.sprite_select, 2);

        // 左侧队伍页签按钮
        this.initTeamTab()

        // 下一步按钮
        this._next_btn = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, this.onNextStep, this);
        this._next_btn.setPosition(this.size.width - 110, 80);
        this._next_btn_txt = NumUnit.initLabelYellow(this._next_btn.width/2, this._next_btn.height/2, this._next_btn, Cache.languageConfig.ShadowNext_labelSize, LANSTR.ShadowSetView_next);
        var menu_next = cc.Menu.create(this._next_btn);
        menu_next.setPosition(0, 0);
        this.addChild(menu_next);

        // 总战斗力
        this._allPower = NumUnit.initLabel(this._next_btn.x, 150, this, Cache.languageConfig.PkTeamSet_powerSize, LANSTR.PkFoeDetial_power + "\n0");
        this._allPower.setHorizontalAlignment(cc.TEXT_ALIGNMENT_CENTER);
    },

    // 队伍标签
    initTeamTab : function()
    {
        var scroll_W = 200
        var itemH = 90
        var scroll_H = 430;
        var allowH = 50
        var tabgap = 1

        var all_itemH = (itemH + tabgap) * this._teamNum + (allowH+tabgap) * (this._teamNum -1)   // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0.5))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        var x = this.bg.x - this.bg.width/2 - 5;
        scrollView.setPosition(x, this.bg.y - 130);
        this.addChild(scrollView, 0);

        var posy = all_itemH  - itemH / 2
        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            var btn = NumUnit.initButtonUI(ShadowRes.choose_bg, ShadowRes.choose_bg, this.chooseTeam, this);
            btn.x = btn.getContentSize().width / 2 + 2
            btn.y = posy
            btn.tag = n

            var image =  index
            this["_team_floor_" + index] = NumUnit.initImage(btn.width/2, btn.height/2, ShadowRes["team_floor_" + image], btn);
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index], this["army_index_" + index])
            this["_team_" + index] = NumUnit.initLabelBlack(btn.width/2, btn.height/2, btn, 22, teamOneString);
            this["_team_floor_" + index].setVisible(n==0)

            scrollView.addChild(btn);

            //箭头
            posy = posy - tabgap - itemH
            NumUnit.initImage(btn.x, posy + 20, ShadowRes.next_arrows, scrollView);

            posy = posy - tabgap - allowH
        }

        this._scrollView = scrollView


    },

    updateScoll:function()
    {
        if(!this._scrollView) return
        var scroll_W = 200
        var itemH = 90
        var scroll_H = 380;
        var allowH = 50
        var tabgap = 1
        var all_itemH = (itemH + tabgap) * this._teamNum + (allowH+tabgap) * (this._teamNum -1)   // 全部 items 的总高度

        var offy = (itemH + tabgap +allowH) * (this._teamNum - 1 - this._select_team)
        offy = offy > (all_itemH - scroll_H) ? all_itemH - scroll_H : offy

        var onUpdate = function()
        {

            this._scrollView.getInnerContainer().setPosition(0, -offy)
        }

        this.scheduleOnce(onUpdate, 0.02);
    },

    chooseTeam : function (btn) {
        if(this._select_team == btn.tag)
            return;

        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            this["_team_floor_" + index].setVisible(false)
        }

        this._select_team = btn.tag;
        this["_team_floor_" + (this._select_team+1)].setVisible(true)
        var str = (this._select_team + 1) == this._teamNum ? LANSTR.ShadowSetView_sure : LANSTR.ShadowSetView_next
        this._next_btn_txt.setString(str);


        this.initNinja();
        // 更新战斗队伍
        this.updateArmy();

        var str = "tean_" + (this._select_team + 1) + ".png"
        this._team_one_img.setSpriteFrame(str);
    },

    _finishFightRequest: function() {
        if (this._fightRequestTimeout) this.unschedule(this._fightRequestTimeout);
        this._fightRequestTimeout = null;
        EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaFight);
        EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossSet3v3ArenaLineup);
        if (this._isReq) Loading.remove();
        this._isReq = false;
        if (this._next_btn) this._next_btn.setEnabled(true);
    },

    _beginFightRequest: function() {
        this._isReq = true;
        if (this._next_btn) this._next_btn.setEnabled(false);
        Loading.add(LANSTR.Loading_txt2, 0);
        var self = this;
        this._fightRequestTimeout = function() {
            self._finishFightRequest();
            NumUnit.prompts(LANSTR.Netty_fail);
            Loading.loadRes(res_main, function() { cc.director.runScene(new MainScene()); });
        };
        this.scheduleOnce(this._fightRequestTimeout, 120);
    },

    onNextStep : function () {
        if (this._isReq || this._replayLoading) return;
        // this._team_floor_1.setVisible(false);
        // this._team_floor_2.setVisible(false);
        // this._team_floor_3.setVisible(false);
        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            this["_team_floor_" + index].setVisible(false)
        }

        if(this._select_team != this._teamNum - 1)
        {
            this._select_team = this._select_team + 1;

            this.updateScoll()
            this.initNinja();
            // 更新战斗队伍
            this.updateArmy();

            var index = this._select_team + 1
            this["_team_floor_" + index].setVisible(true);
            var image = "tean_" + index + ".png"
            this._team_one_img.setSpriteFrame(image);

            if(this._select_team == this._teamNum - 1)
            {
                this._next_btn_txt.setString(LANSTR.ShadowSetView_sure);
            }
        }
        else
        {
            var index = this._select_team + 1
            this["_team_floor_" + index].setVisible(true);
            var image = "tean_" + index + ".png"
            this._team_one_img.setSpriteFrame(image);

            for(var n = 0; n < this._teamNum; n++)
            {
                var index = n + 1
                var army = this["army_arr_" + index]
                if(army.length <= 0)
                {
                    NumUnit.prompts(LANSTR["ShadowSetView_"+ index + "duimeiren"]);
                    return
                }
            }


            // 进入战斗
            var heroIdsList = []

            for(var n = 0; n < this._teamNum; n++)
            {
                heroIdsList[n] = ""
                var army_arr = this["army_arr_" + (n+1)]
                for(var i in army_arr) {
                    if(i == (army_arr.length-1))
                        heroIdsList[n] += army_arr[i].config.id;
                    else
                        heroIdsList[n] += army_arr[i].config.id + ",";
                }
            }


            EventDispatcher.shared().addListener(SVRCMD.CrossSet3v3ArenaLineup, function (cmd, data) {
                EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossSet3v3ArenaLineup);
                var errorcode = pkgReader.getPkgError(data);
                if(errorcode) {
                    this._finishFightRequest();
                    return;
                }

                SoundManager.playEffect(res.battleStartBgm);
                Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaFight, [this._npcData.server_id,this._npcData.player_id]);  // 发送战斗数据
            }, this);

            this._beginFightRequest();
            Netty.shared().sendPackage(SVRCMD.CrossSet3v3ArenaLineup, [1, heroIdsList[0], heroIdsList[1], heroIdsList[2]]);

            EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaFight, function(cmd, data) {
                EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaFight);
                var errorcode = pkgReader.getPkgError(data);
                if (errorcode) {
                    this._finishFightRequest();
                    return;
                }

                var bm_arr = [];
                for(var n = 0; n < this._teamNum; n++)
                {
                    var allstr1 = data.data["fightData"+(n+1)] || "";

                    if(allstr1.length > 0)
                    {
                        var datasource1 = getBattleRecData(data.data.useZip, allstr1);
                        if(!datasource1) {
                            this._finishFightRequest();
                            NumUnit.prompts(LANSTR.ERROR_REPLAYDATA+ (n+1));
                            return;
                        }
                        var bm1 = BattleModle.getModleFromString(datasource1.bm.split(","));
                        var rpd1 = new ReplayData(bm1);
                        rpd1.data = datasource1;
                        bm1.replaydata = rpd1;
                        bm1.result = rpd1.data.result;
                        bm1.resetForReplay();

                        bm_arr.push(bm1);
                    }

                }

                //跳转至战斗场景并播放录像
                cc.log("开始播放录像（首次）");

                if (!bm_arr.length) {
                    this._finishFightRequest();
                    NumUnit.prompts(LANSTR.ERROR_REPLAYDATA);
                    return;
                }
                var bm1 = bm_arr[0]
                var bg = Cache.pkBg;
                var resources = NumUnit.prepareLoadingRes(bm_arr);
                resources = resources.concat(res_fight);
                resources = resources.concat([bg]);
                // Loading replaces this scene and runs onExit before its callback.
                // Finish the request while native controls are still alive; the loader owns replay next.
                this._replayLoading = true;
                this._finishFightRequest();
                if (this._next_btn) this._next_btn.setEnabled(false);
                var replayStarted = false;
                Loading.loadRes(resources, function () {
                    if (replayStarted) return;
                        replayStarted = true;
                    var rs = new ReplayScene();
                    rs.setReplayData(bg, bm1, true, bm_arr);
                    cc.director.runScene(rs);
                });

            }, this);
        }
    },

    initNinja : function () {
        // 忍者
        this.hero_arr = [];
        var arr_getHero = [];
        for(var i in gamePlayer.getHeros) {     // 玩家自己的英雄
            if((this._select == Hero.TROOP_ALL) || (this._select == gamePlayer.getHeros[i].config.type)) {
                if (gamePlayer.getHeros[i].has_awake) arr_getHero.push(gamePlayer.getHeros[i]);
            }
        }

        // 避免受其他战斗模块选英雄后改变英雄选中状态影响
        for(var i in arr_getHero) {
            arr_getHero[i].ischoosed = false;
                var index = this._select_team + 1
                for(var j in this["army_arr" +index])
                {
                    if(arr_getHero[i].id == this["army_arr" +index][j].id) {
                        arr_getHero[i].ischoosed = true;
                    }
                }
        }
        this.onSortHero(arr_getHero);

        // 切换页签时先删除之前的
        if(this.scrollView) {
            this.scrollView.removeFromParent();
            this.scrollView = null;
        }

        this.scrollView = ccui.ScrollView.create();
        this.scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        this.scrollView.setTouchEnabled(true);
        this.scrollView.setSize(cc.size(700, 370 - 90));
        this.scrollView.x = this.bg.x - this.scrollView.width/2;
        this.scrollView.y = this.scrollView.height/2 + 30 + 30;
        this.addChild(this.scrollView);

        // 显示对手信息
        this._def_bg = NumUnit.initImage(this.bg.x, this.bg.y + this.bg.height/2 - 76, ShadowRes.opponent_floor, this);
        this._team_one_img = NumUnit.initImage(this._def_bg.x - this._def_bg.width/2 + 90, this._def_bg.y + 25, ShadowRes.tean_1, this);
        var def_txt = NumUnit.initLabel(this._team_one_img.x, this._team_one_img.y - 60, this, Cache.languageConfig.Shadow_duifang, LANSTR.ShadowEmbattleView_duifangzhenrong);
        this.npcArmy(); // 对手阵容

        var innerWidth = this.scrollView.width;
        var innerHeight = (parseInt(arr_getHero.length / 5) + 1) * (100 + this.gap);
        this.scrollView.setInnerContainerSize(cc.size(innerWidth, innerHeight));

        for(var j = 0; j < arr_getHero.length; j++)
        {
            var item = new Cross3v3SetHeroItem(arr_getHero[j], this.army_arr_1, this.army_arr_2, this.army_arr_3, this.army_arr_4, this.army_arr_5, this.army_arr_6, this.army_arr_7, this._select_team, this._teamNum);
            item.x = innerWidth/2 - (item.width + this.gap) * (2 - j%5);
            item.y = this.scrollView.getInnerContainerSize().height - item.height/2 - (item.height + this.gap) * parseInt(j/5) - this.gap/2;
            this.hero_arr.push(item);
            this.scrollView.addChild(this.hero_arr[j]);
        }
    },

    // 对手阵容
    npcArmy : function () {
        // 第一名都不显示，前50名2、3队都不显示，50-500不显示3队，500名以后都显示
        var index = this._select_team + 1

        var def_heros_1 = null;
        if(this._npcData["def_heros_" + index].length > 0) {
            def_heros_1 = JSON.parse(this._npcData["def_heros_" + index]);
        }

        var showTeam = this._teamNum == 7 ? 2 : 1
        if(index > showTeam)
        {
            for(var i = 0; i < 5; i++) {
                NumUnit.initImage(this._def_bg.x - 120 + 90*i, this._def_bg.y, ShadowRes.unknown, this);
            }
        } else {
            if(def_heros_1) {
                for (var i = 0; i < def_heros_1.length; i++) {
                    var icon_id = Hero.getIconByHeroIdNQuality(def_heros_1[i].hero_id, def_heros_1[i].quality);
                    var headImg = NumUnit.initImageTwo(this._def_bg.x - 120 + 90*i, this._def_bg.y, "#head_" + icon_id + ".jpg", "#head_quality_" + def_heros_1[i].quality + ".png", this, 0, 0.5, 0.5);
                    headImg.setScale(0.75);
                    var floor = NumUnit.initImage(20, 20, UiRes.team_level, headImg);
                    NumUnit.initLabel(floor.width/2, floor.height/2, floor, 24, def_heros_1[i].lv);

                    var hero = def_heros_1[i]
                    if(hero.bagate_level && hero.bagate_level> 0){
                        NumUnit.initImage(headImg.width-15, headImg.height-15, NumUnit.getBamenSprite(hero.bagate_level), headImg);
                    }
                    else{
                        NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[hero.beast], null, null,0,0,1,1);
                    }
                }
            }
            
        }

    },

    // 英雄按先品质、后等级、最后id排列
    onSortHero : function(arr) {
        arr.sort(function(a, b){
            if(a.quality.quality < b.quality.quality)
                return 1;
            else if(a.quality.quality > b.quality.quality)
                return -1;
            else {
                if(a.level < b.level)
                    return 1;
                else if(a.level > b.level)
                    return -1;
                else {
                    if(a.config.id < b.config.id)
                        return -1;
                    else
                        return 1;
                }
            }
        });

        return arr;
    },

    // 选择页签
    onTableSelect:function(btn) {
        if (this._select == btn.tag)
            return;
        this._select = btn.tag;
        this.initNinja();
        this.sprite_select.y = this.bg.y + this.bg.height / 2 - 75 * (this._select) - 170;
        this.sprite_select.txt.setString(this.tabName[this._select]);

        var str = "tean_" + (this._select_team + 1) + ".png"
        this._team_one_img.setSpriteFrame(str);

        cc.log("切页" + btn.tag);
    },

    // 更新战斗队伍
    updateArmy : function () {
        if(this.armyScrollView)
            this.armyScrollView.removeFromParent();

        this.armyScrollView = ccui.ScrollView.create();
        this.armyScrollView.setDirection(ccui.ScrollView.DIR_HORIZONTAL);
        this.armyScrollView.setTouchEnabled(true);
        this.armyScrollView.setAnchorPoint(cc.p(0, 0));
        this.armyScrollView.setSize(cc.size(750, 180));
        this.armyScrollView.setPosition(this.army_bg.x - this.army_bg.width/2 + 30, this.army_bg.y - 35);
        this.addChild(this.armyScrollView);

        var innerWidth = this.armyScrollView.width;
        var innerHeight = this.armyScrollView.height;
        this.armyScrollView.setInnerContainerSize(cc.size(innerWidth, innerHeight));

        var army_arr = this["army_arr_" + (this._select_team+1)]


        var power = 0;
        for(var i = 0; i < army_arr.length; i++)
        {
            var frame = this.getChildByTag(1000 + i);
            var item = new FightArmyHeroItem(army_arr, i);
            item.setAnchorPoint(cc.p(0,0.5));
            item.x = 8 + (4-i) * 137;
            item.y = this.armyScrollView.height / 2
            this.armyScrollView.addChild(item);
            power += army_arr[i].getPower();
        }

        this._allPower.setString(LANSTR.PkFoeDetial_power + "\n" + power);
    },

    // 选择忍者
    onChooseHero : function (data) {
        var army_arr = [];          // 当前队伍
        var army_other_arr = [];    // 其余队伍

        var index = this._select_team + 1
        army_arr = this["army_arr_" + index];
        //army_other_arr = this.army_arr_2.slice(0);

        for(var i = 0; i < this._teamNum; i++)
        {
            if(i != this._select_team)
            {
                var army = this["army_arr_"+(i+1)]
                for(var n in army) {
                    army_other_arr.push(army[n]);
                }
            }
        }

        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {    // 选择相同忍者
                // 从战斗队伍飞到选择区域
                this.flyBackEffect(data);
                return;
            } else if(army_arr[i].config.id == data.config.id) {
                NumUnit.prompts(LANSTR.FightEmbattleView_notongshishangchang);
                return;
            }
        }

        for(var i in army_other_arr) {
            if(army_other_arr[i].config.id == data.config.id) {
                NumUnit.prompts(LANSTR.ShadowSetView_notchooseotherarmy);
                return;
            }
        }

        if(this["army_index_" + index] >= 5)
        {
            NumUnit.prompts(LANSTR.ShadowSetView_onlyfive);
            return;
        }

        this["army_index_" + index]++;


        for(var i = 0; i < this._teamNum; i++)
        {
            var index = i + 1
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index], this["army_index_" + index]);
            this["_team_"+index].setString(teamOneString)
        }

        data.ischoosed = true;
        army_arr.push(data)


        this.onArmySort();
        EventDispatcher.shared().dispatchEvent(EventConst.updateHeroChoosedStatus, [this._select_team, data]);

        // 忍者飞到战斗队伍效果
        this.enterArmyEffect(data);
    },

    // 忍者飞到战斗队伍效果
    enterArmyEffect : function(data) {
        // 计算出起始点
        var obj = null;
        for(var i in this.hero_arr) {
            if(data.id == this.hero_arr[i]._hero.id){
                obj = this.hero_arr[i];
            }
        }
        var star_pos = obj.convertToWorldSpaceAR(cc.p(0.5, 0.5));
        var icon_id = Hero.getHeroAwakenIconId(data);
        var img = NumUnit.initImageTwo(star_pos.x, star_pos.y, "#head_" + icon_id + ".jpg", "#head_quality_" + data.quality.quality + ".png", this, 10);
        var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, img, 1);
        var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, data.level);
        icon_lv.scale = 0.8;
        if(data.id > Hero.Hire_ID_BASE) {
            NumUnit.initImage(icon_lv.x + 20, img.height - 20, UiRes.icon_hire, img, 1);
        }

        var army_arr = this["army_arr_" + (this._select_team + 1)]

        var index = null;
        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {
                index = i;
            }
        }

        // 计算出终点
        var _this = this;
        var end_pos = {x:this.army_bg.x - 275 + (4 - index)*137, y:93};
        var action = cc.MoveTo.create(0.15, cc.p(end_pos.x, end_pos.y));
        img.runAction(cc.Sequence.create(action, cc.CallFunc.create(function(){
            img.removeFromParent();
            img = null;

            _this.updateArmy();
        }, this)));
    },

    // 从战斗队伍飞到选择区域
    flyBackEffect : function(data) {
        var army_arr = this["army_arr_" + (this._select_team + 1)]

        // 起始点
        var index = null;
        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {
                index = i;
            }
        }
        var star_pos = {x:this.army_bg.x - 275 + (4 - index)*137, y:93};
        var icon_id = Hero.getHeroAwakenIconId(data);
        var img = NumUnit.initImageTwo(star_pos.x, star_pos.y, "#head_" + icon_id + ".jpg", "#head_quality_" + data.quality.quality + ".png", this, 10);
        img.setCascadeOpacityEnabled(true);
        var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, img, 1);
        icon_lv.setCascadeOpacityEnabled(true);
        var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, data.level);
        icon_lv.scale = 0.8;
        if(data.id > Hero.Hire_ID_BASE) {
            NumUnit.initImage(icon_lv.x + 20, img.height - 20, UiRes.icon_hire, img, 1);
        }

        // 获取完起始点后更新作战队伍
        data.ischoosed = false;

        for(var i in army_arr) {
            if (army_arr[i].id == data.id) {
                army_arr.splice(i, 1);
                this["army_index_"+(this._select_team + 1)]--;
            }
        }


        for(var i = 0; i < this._teamNum; i++)
        {
            var index1 = i + 1
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index1], this["army_index_" + index1]);
            this["_team_"+index1].setString(teamOneString)
        }

        this.onArmySort();
        this.updateArmy();
        EventDispatcher.shared().dispatchEvent(EventConst.updateHeroChoosedStatus, [this._select_team, data]);

        // 终点
        var obj = null;
        var end_pos = null;
        for(var i in this.hero_arr) {
            if(this.hero_arr[i]._hero.id == data.id) {
                obj = this.hero_arr[i];
            }
        }
        if(obj)
            end_pos = obj.convertToWorldSpaceAR(cc.p(0.5, 0.5));
        else
            end_pos = {x:WINSIZE.width/2, y:WINSIZE.height/2};

        var action = cc.MoveTo.create(0.3, cc.p(end_pos.x, end_pos.y));
        var action1 = cc.FadeOut.create(0.15);
        img.runAction(action1);
        img.runAction(cc.Sequence.create(action, cc.CallFunc.create(function(){
            img.removeFromParent();
            img = null;

        }, this)));
    },

    // 战斗队伍忍者排序
    onArmySort : function () {

        var army_arr = this["army_arr_" + (this._select_team + 1)]
        army_arr.sort(function(a, b){
                if(Config.skill[a.config.id].getValByKey("target_point") > Config.skill[b.config.id].getValByKey("target_point")){
                    return 1;
                }else if(Config.skill[a.config.id].getValByKey("target_point") < Config.skill[b.config.id].getValByKey("target_point")){
                    return -1;
                }else{
                    return a.config.id - b.config.id;
                }
        });

    },

    onExit : function () {
        this._finishFightRequest();
        for(var i = 0; i < this.hero_arr.length; i++)
        {
            this.hero_arr[i]._hero.ischoosed = false;
        }
        EventDispatcher.shared().removeListener(EventConst.chooseHero);
        this._super();
    }
});

/**
 * Created by Administrator on 2014/12/8.
 *
 * "规则说明"界面
 */
var Cross3v3Explain = BaseLayer.extend({

    _bg : null,

    ctor : function() {
        this._super();

        this.init_bg();
    },

    init_bg : function() {
        var bg = this._bg = NumUnit.initScale9Sprite(WINSIZE.width/2, WINSIZE.height/2, 800, 500, this, 2);
        NumUnit.initBtnClose(bg.x + bg.width/2 - 10, bg.y + bg.height/2 - 10, this, this.onClose);

        var title_floor = NumUnit.initImage(bg.width/2, bg.height - 30, UiRes.text_di_red, bg);
        var zs_left = NumUnit.initImage(title_floor.x - 220, title_floor.y, UiRes.explain_zs, bg, 1);
        var zs_right = NumUnit.initImage(title_floor.x + 220, title_floor.y, UiRes.explain_zs, bg, 1);
        zs_right.scaleX = -1;
        NumUnit.initLabel(title_floor.width/2, title_floor.height/2, title_floor, 30, "XS 3v3 Awakening Arena", cc.color.YELLOW);

        var intro = NumUnit.initLabel(0, 0, null, 22, "Mở từ cấp 70. Xếp 3 đội ninja đã thức tỉnh, mỗi đội tối đa 5 ninja và không trùng ninja giữa các đội. Thắng 2 hiệp để thắng trận. Có 5 lượt miễn phí mỗi ngày. Mỗi lần mua thêm 1 lượt, giá lần lượt là 100, 200, 300, 400 và 500 kim cương, tối đa 5 lần mỗi ngày. Xóa hồi chiêu tốn 100 kim cương. Thưởng xếp hạng được gửi qua thư lúc 07:30 giờ Việt Nam.", gameColor.orange, null, 720,0,0,1);

        var hei = intro.getContentSize().height + 50;
        if(hei < 420)
            hei = 420;

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(720, 420));
        scrollView.setInnerContainerSize(cc.size(720, hei));
        scrollView.setPosition(this._bg.x - this._bg.width / 2 + 40, this._bg.y - this._bg.height / 2 + 10);
        this.addChild(scrollView, 2);

        intro.y = hei;
        scrollView.addChild(intro);
    },

    onExit : function() {
        if(this._bg)
            cc.eventManager.removeListeners(this._bg);
        this._super();
    }
});
/**
 * Created by Administrator on 2014/12/8.
 *
 * "对战记录"界面
 */
var Cross3v3FightNotes = BaseLayer.extend({

    scrollView:null,
    scrollBg:null,
    _itemH:106,         // 单个 item 的高度
    gap:8,             // 滚动条间距
    scroll_W:0,         // 滚动条宽 高
    scroll_H:0,

    _pkNotes:null,

    ctor : function() {
        this._super();

        this._pkNotes = [];

        var scrollBg = this.scrollBg = cc.Sprite.create(resPlist.shop_mainpanel);
        scrollBg.x = WINSIZE.width / 2;
        scrollBg.y = WINSIZE.height / 2;
        this.addChild(scrollBg);

        NumUnit.initImage(scrollBg.width/2, scrollBg.height - 27, resPlist.pvp_note_title, scrollBg);

        this.scroll_W = scrollBg.width - 40;
        this.scroll_H = scrollBg.height - 90;

        NumUnit.initBtnClose(scrollBg.x + scrollBg.width / 2 - 10, scrollBg.y + scrollBg.height / 2 - 10, this, this.onClose);

        this.addScroll();
    },

    addScroll : function() {
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaFightHistory, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaFightHistory);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            this._pkNotes = data.data.history;
            this.initScroll();
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaFightHistory, []);
    },

    initScroll : function () {
        var len = this._pkNotes.length;
        if(len <= 0)
            return ;
        else if(len > 15)
            len = 15;

        var all_itemH = (this._itemH + this.gap) * len;      // 全部 items 的总高度
        if(all_itemH < this.scroll_H)
            all_itemH = this.scroll_H;

        // 创建滚动条
        this.scrollView = ccui.ScrollView.create();
        this.scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        this.scrollView.setSize(cc.size(this.scroll_W, this.scroll_H));
        this.scrollView.setInnerContainerSize(cc.size(this.scroll_W, all_itemH));
        this.scrollView.setPosition(this.scrollBg.x - this.scrollBg.width / 2 + 20, this.scrollBg.y - this.scrollBg.height / 2 + 20);
        this.addChild(this.scrollView, 2);

        for(var i = 0; i < len; i++) {
            var item = new Cross3v3NotesItemRender(this._pkNotes[i]);
            item.setPosition((this.scroll_W - item.width) / 2, all_itemH - this._itemH - (this._itemH + this.gap) * i);
            this.scrollView.addChild(item);
        }
    },

    onExit : function () {
        this._pkNotes = null;
        this._super();
    }
});
/**
 * Created by Administrator on 2014/12/9.
 *
 * "英雄榜每个item弹窗界面"
 */
var Cross3v3FoeDetial = BaseLayer.extend({

    _bg : null,

    ctor : function(obj, data){
        this._super();
        this.bgTouch = true;

        var sprite = NumUnit.initScale9Sprite(0,0, 560, 500, null, 2);
        var bg = this._bg = NumUnit.initPopupBg(WINSIZE.width / 2, WINSIZE.height / 2, sprite, this);

        var img_head = NumUnit.initImageTwo(110, bg.height - 60,gamePlayer.getIcon(data.icon), gamePlayer.getFrame(data.icon), bg);
        img_head.scaleX = img_head.scaleY = 0.6;
        var level_floor = NumUnit.initImage(img_head.x + 80, img_head.y, UiRes.team_level, bg);
        NumUnit.initLabel(level_floor.width/2, level_floor.height/2, level_floor, 20, data.player_lv);
        level_floor.scaleX = level_floor.scaleY = 0.9;
        var name = data.player_name;
        if(name.length <= 0)
            name = LANSTR.nonameteam;
        NumUnit.initLabel(img_head.x + 120, img_head.y, bg, 24, name, null,null,0,0,0);

        var txt_rank = NumUnit.initLabel(70, bg.height - 130, bg, 24, LANSTR.ShadowFoeDetial_shangcijiesuanrank, gameColor.orange, null, 0,0,0);
        var txt_win_count = NumUnit.initLabel(txt_rank.x, txt_rank.y - 35, bg, 24, LANSTR.PkFoeDetial_win, gameColor.orange, null, 0,0,0);

        var num_rank = NumUnit.initLabel(260, txt_rank.y, bg, 30, data.rank, null, null, 0,0,0);
        var num_win_count = NumUnit.initLabel(num_rank.x, txt_win_count.y, bg, 24, obj.win_count, null, null, 0,0,0);


        this._teamNum = obj.team_num

        var scroll_W = this._bg.width - 20
        var itemH = 90
        var scroll_H = this._bg.height - 200;
        var tabgap = 3

        var all_itemH = (itemH + tabgap) * this._teamNum - tabgap  // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        scrollView.setPosition(this._bg.width/2, 10);
        this._bg.addChild(scrollView);

        var x = 0
        var posy = all_itemH  - itemH / 2
        for(var n = 0; n < this._teamNum; n++)
        {
            var item = this.createOneItem(n, obj, data.rank);
            item.x = x
            item.y = posy 
            posy = posy - tabgap - itemH
            scrollView.addChild(item)
        }

    },

    createOneItem : function(index, data, rank)
    {
        var node = cc.Node.create();
        node.setContentSize(cc.size(this._bg.width - 20, 90))
        var posy = 0
        var image = "tean_" + (index+1)
        NumUnit.initImage(50, posy, ShadowRes[image], node);

        var rankShowList = [1, 50, 500, 600, 700, 800, 900]

        var showTeam = this._teamNum == 7 ? 2 : 1

        var def_heros = null;
        if(data["def_heros_" + (index+1)].length > 0) {
            def_heros = JSON.parse(data["def_heros_" + (index + 1)]);
        }
        if(index + 1 > showTeam) 
        {
            for(var i = 0; i < 5; i++) {
                NumUnit.initImage(130+90*i, posy, ShadowRes.unknown, node);
            }
        } else {
            if(def_heros) {
                for (var i = 0; i < def_heros.length; i++) {
                    var icon_id = Hero.getIconByHeroIdNQuality(def_heros[i].hero_id, def_heros[i].quality);
                    var headImg = NumUnit.initImageTwo(130 + 90*i, posy, "#head_" + icon_id + ".jpg", "#head_quality_" + def_heros[i].quality + ".png", node, 0, 0.5, 0.5);
                    headImg.setScale(0.75);
                    var floor = NumUnit.initImage(20, 20, UiRes.team_level, headImg);
                    NumUnit.initLabel(floor.width/2, floor.height/2, floor, 24, def_heros[i].lv);


                    var hero = def_heros[i]
                    if(hero.bagate_level && hero.bagate_level> 0){
                        NumUnit.initImage(headImg.width-15, headImg.height-15, NumUnit.getBamenSprite(hero.bagate_level), headImg);
                    }
                    else{
                        NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[hero.beast], null, null,0,0,1,1);
                    }
                }
            }
        }

        return node

    },

    onShowheadItem : function (def_heros, i, yy) {

        var icon_id = Hero.getIconByHeroIdNQuality(def_heros[i].hero_id, def_heros[i].quality);
        var headImg = NumUnit.initImageTwo(130 + 90*i, this._bg.y - yy, "#head_" + icon_id + ".jpg", "#head_quality_" + def_heros[i].quality + ".png", this._bg, 0,0.5,0.5);
        headImg.setScale(0.75);
        var floor = NumUnit.initImage(20, 20, UiRes.team_level, headImg);
        NumUnit.initLabel(floor.width/2, floor.height/2, floor, 24, def_heros[i].lv);
        //NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[def_heros[i].beast], null, null,0,0,1,1);
        var hero = def_heros[i]
        if(hero.bagate_level && hero.bagate_level> 0){
            NumUnit.initImage(headImg.width-15, headImg.height-15, NumUnit.getBamenSprite(hero.bagate_level), headImg);
        }
        else{
            NumUnit.initLabelYellow(headImg.width-5, headImg.height-5, headImg, 26, Tails.TAILS_NUM[hero.beast], null, null,0,0,1,1);
        }
    },

    onExit : function() {
        if(this._bg)
            cc.eventManager.removeListeners(this._bg);
        this._super();
    }
});

/**
 * Created by Administrator on 2014/12/8.
 *
 * "影之竞技场" 界面
 */
var Cross3v3MainView = BaseLayer.extend({

    _targe : null,
    _reward_hourly : null,  // 当前排名可累计数值
    _reward_total : null,   // 累计可以领取奖励数值

    _txt_remain:null,       // 剩余次数文字
    _txt_times:null,        // 挑战次数文本
    _txt_time_cold:null,    // 冷却时间文本
    _txt_pk_again:null,     // 可再次挑战
    _img_stone_clear:null,  // 宝石图－重置
    _txt_stone_clear:null,  // 宝石花费－重置
    _btn_clear:null,        // 重置按钮

    _txt_buy:null,          // 花费文字
    _img_stone_buy:null,    // 宝石图－购买
    _txt_stone_cost:null,   // 宝石花费－购买
    _txt_times_buy:null,    // 购买次数
    _btn_buy:null,          // 购买按钮

    _defend_bg : null,      // 防守阵容底

    _def_id_arr : [],       // 防守阵容id

    _myDataInfo : null,     // 竞技场个人信息
    _myRank : null,         // 当前排名
    _fightCount : null,     // 挑战次数
    rankList :[],
    gap : 20,


    ctor:function(targe) {
        this._super();

        this._targe = targe;
        this._def_id_arr = [];
        this.rankList = [];

        MAINSCENE.currentViewStatus = MAINSCENE.CROSS_SHADOW;
    },



    addRes:function() {
        this._super(res_shadow);
    },

    initLayer:function() {
        this._super();

        var bg = this._bg = NumUnit.initImage(WINSIZE.width/2, WINSIZE.height/2 - 20, MapRes.Map_fightgo_bg, this);
        var di = NumUnit.initImage(bg.width/2, bg.height - 55, MapRes.intro_bg, bg, 1);
        di.setScaleY(2.1);
        NumUnit.initBtnBack(50, WINSIZE.height-50, this, this.onClose, 3);

        // 获取个人信息
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaAllRankInfo, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaAllRankInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode || !data.data) {
                return;
            }

            this._rankData = data.data
            this._myDataInfo = this._rankData.my_info;
            this._myRank = this._myDataInfo.cur_rank;

            gamePlayer.crossRankLv = this._myDataInfo.lv


            this.doRankData(this._rankData)
            this.initBg();

        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaAllRankInfo, []);
    },

    doRankData: function(datas)
    {
        for(k in datas)
        {
            var data = datas[k]
            if(k!= "my_info")
            {
                this.rankList.push(data)
            }
        }

        this.rankList.sort(function(a, b) {
            return a.lv - b.lv;
        });
    },


    initBg:function() {
        var level = NumUnit.initLabel(40, this._bg.height - 60, this._bg, 28, "Lv:" + this._myDataInfo.min_lv + "~" + this._myDataInfo.max_lv, null, null, 0,0,0);

        var btn_explain = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onExplain, this);
        btn_explain.setPosition(460, level.y);
        NumUnit.initLabelWithStrParser(btn_explain.width/2, btn_explain.height/2, btn_explain,LANSTR.PkView_explain,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var btn_rank = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onPkRank, this);
        btn_rank.setPosition(btn_explain.x + 130, btn_explain.y);
        NumUnit.initLabelWithStrParser(btn_rank.width/2, btn_rank.height/2, btn_rank,LANSTR.PkView_rank,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var btn_fight_notes = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onFightNotes, this);
        btn_fight_notes.setPosition(btn_rank.x + 130, btn_explain.y);
        NumUnit.initLabelWithStrParser(btn_fight_notes.width/2, btn_fight_notes.height/2, btn_fight_notes,LANSTR.PkView_notes,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var menu = cc.Menu.create(btn_explain, btn_rank, btn_fight_notes);
        menu.setPosition(0,0);
        this._bg.addChild(menu, 3);


        var txt_rank_my = NumUnit.initImage(40, level.y - 60, resPlist.txt_rank_my, this._bg, 2, 0);       // 我的排名
        this._txt_rank_my = NumUnit.initLabelBMF(txt_rank_my.x + 97, txt_rank_my.y+10, this._bg, 16, this._myRank, font.font_rank_fnt, 0);
        this._txt_rank_my.setLocalZOrder(2);

        this.initScorll();
    },

  

    onExplain : function() {
        var explain = new Cross3v3Explain();
        this._targe.addChild(explain, 20);
    },

    onPkRank : function() {
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaRank, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaRank);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;   
            }

            var rank = new Cross3v3RankView(data.data.ranks, this._myDataInfo, this.rankList);
            this._targe.addChild(rank, 20);
        }, this);

        Loading.add();
        var level = this._myDataInfo.lv
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaRank, [level]);
    },

    onFightNotes : function() {
        var note = new Cross3v3FightNotes();
        this._targe.addChild(note, 20);
    },

    

    

    initScorll:function()
    {
        var scroll_W = this._bg.width - 40
        var itemW = 200
        var scroll_H = this._bg.height - 158;

        var bg = NumUnit.initScale9Sprite(this._bg.width / 2, scroll_H + 10, scroll_W, scroll_H, this._bg, 1, null, 0.5, 1);


        var len = this.rankList.length;
        var all_itemW = (itemW + this.gap) * this.rankList.length;      // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0, 0))
        scrollView.setDirection(ccui.ScrollView.DIR_HORIZONTAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(all_itemW, scroll_H));
        scrollView.setPosition(0, 0);
        bg.addChild(scrollView, 1);


        var offx = 0
        var level = gamePlayer.team_lv
        for(var n = 0; n < this.rankList.length; n++)
        {
            var data = this.rankList[n]
            data.isCanJoin = this._myDataInfo.lv == data.lv
            var item = new Cross3v3MainViewItem(data, this._targe, this, this.rankList);
            item.setAnchorPoint(0, 0)
            item.setPosition((itemW+ this.gap) * n, 0);
            scrollView.addChild(item);

            if(this._myDataInfo.lv == data.lv)
            {             

                offx = (itemW + this.gap) * n
                offx = offx > (all_itemW - scroll_W) ? all_itemW - scroll_W : offx
            }

        }


        var onUpdate = function()
        {

            scrollView.getInnerContainer().setPosition(-offx, 0)
        }

        this.scheduleOnce(onUpdate, 0.1);
    },

    onExit : function() {
        if(this._defend_bg)
        cc.eventManager.removeListeners(this._defend_bg);
        EventDispatcher.shared().removeListenerByDelgate(this);
        this._def_id_arr = [];
        this._super();
    }
});
/**
 * Created by Administrator on 2014/12/9.
 */
ccui.Layout.extend = cc.Class.extend;

var Cross3v3MainViewItem = ccui.Layout.extend({

    _data : null,

    ctor : function (data, mainSec, target, rankList) {
        this._super();

        this._data = data;
        this._target = target
        this._mainSec = mainSec
        this._rankList = rankList
        // bg.anchorX = bg.anchorY = 0;

        // bg.scaleX = 0.8
        // bg.setPosition(0,0);
        // this.addChild(bg);
        var height = 400
        var width = 200
        this.setSize(cc.size(width, height));

        NumUnit.initLabel(width / 2, height - 30, this, 28, "Lv:" + data.min_lv + "~" + data.max_lv, null, null, 0,0,0.5, 1);
        //NumUnit.initLabel(width / 2, height - 60, this, 28, "%" + data.bonus_rate + "Point", null, null, 0,0,0.5, 1);

        var _this = this;
        var info = data.data
        var icon_id = Math.round(info.icon  % 100000)

        var headInfo = Config.player_head[icon_id];
        if(headInfo) var scale = headInfo.scale || 1



        cc.loader.load(["res/character/skeleton_" + icon_id + ".json", "res/character/texture_" + icon_id + ".json", "res/character/texture_" + icon_id + ".png"], function(){

            var armatureHero = DragonBonesNode.create("skeleton_" + icon_id, "texture_" + icon_id, "character_" + icon_id);
            if(!armatureHero)
                return ;

            armatureHero.setPosition(width/ 2, height - 250);
            _this.addChild(armatureHero);
            armatureHero.gotoAndPlay("wait");
            juggler.add(armatureHero);
            _this.armatureHero = armatureHero
            armatureHero.scale = scale
        });

        if(info.server_id != 0)
        {
            NumUnit.initLabel(width / 2, 135, this, 28, "S" + info.server_id, null, null, 0,0,0.5, 1);
        }


        var playerName = info.player_name
        if(playerName == null || playerName == "") {
            playerName = LANSTR.AboardView_txt_name
        }


        NumUnit.initLabel(width / 2, 95, this, 28, playerName, null, null, 0,0,0.5, 1);
    
        var join_btn = NumUnit.initButtonUI(resPlist.activity_join, resPlist.activity_join, this.toJoin, this);
        join_btn.setPosition(width/2, 35);
        this.addChild(join_btn)

        if(data.isCanJoin) 
            join_btn.setColor(cc.color(255, 255, 255))
        else
            join_btn.setColor(cc.color(80, 80, 80))
    },

    toJoin : function () {
        if(!this._data.isCanJoin) return
        if(this._target) this._target.removeFromParent()
        var layer = new Cross3v3View(this._mainSec, this._rankList);
        if(this._mainSec) this._mainSec.addChild(layer, tagMain.NINJA_MAIN_LAYER, this.popupTag);
    },

    onExit:function() {
        if(this.armatureHero)
            juggler.remove(this.armatureHero);
        this._super();
    }

});
/**
 * Created by Administrator on 2014/12/9.
 */
ccui.Layout.extend = cc.Class.extend;

var Cross3v3NotesItemRender = ccui.Layout.extend({

    _data : null,

    ctor : function (data) {
        this._super();

        this._data = data;
        this.initBg();
    },

    initBg : function() {
        var bg = NumUnit.initImage(0,0,resPlist.pvp_panel, this, 0,0,0);
        this.setSize(cc.size(bg.width, bg.height));

        var wincount = 0
        var vaildCount = 0
        var teamMax = 3
        for(var i = 1; i <= teamMax; i++)
        {
            if(this._data["is_atk_win_" + i] == 1)
            {
                wincount++
            }

            if(this._data["is_atk_win_" + i] != 3)
            {
                vaildCount++
            }
        }
        var is_win = (wincount >= Math.ceil(vaildCount/2))

        if(!Netty.isHistoryAttacker(this._data))
        {
            is_win = !is_win
        }



        if (this._data.viewer_is_win !== undefined) is_win = Number(this._data.viewer_is_win) === 1;
        var rankChange = this._data.viewer_rank_change !== undefined ? Number(this._data.viewer_rank_change) :
            (Netty.isHistoryAttacker(this._data) ? Number(this._data.rank_change || 0) : -Number(this._data.rank_change || 0));

        if(is_win) {
            NumUnit.initImage(55, bg.height/2, resPlist.pvp_icon_win, this);
            if(rankChange > 0) {
                var img_up = NumUnit.initImage(120, 65, resPlist.pvp_icon_up, this);
                NumUnit.initLabel(img_up.x+3, img_up.y - 42, this, 26, Math.abs(rankChange), gameColor.gold);
            }
        } else {
            NumUnit.initImage(55, bg.height/2, resPlist.pvp_icon_lose, this);
            //if(is_win == 2 && this._data.def_id == gamePlayer.id) {
            if(rankChange < 0) {
                var img_down = NumUnit.initImage(120, 65, resPlist.pvp_icon_down, this);
                NumUnit.initLabel(img_down.x+3, img_down.y - 42, this, 26, Math.abs(rankChange), gameColor.gold);
            }
        }

        // 头像
        var iconId = Netty.isHistoryAttacker(this._data) ? this._data.def_icon : this._data.atk_icon
        var icon = NumUnit.initImageTwo(210, bg.height/2, gamePlayer.getIcon(iconId), gamePlayer.getFrame(iconId), this);
        icon.setScale(0.75);

        var name_floor = NumUnit.initImage(320, 70, resPlist.rank_name_floor, this, 0, 0);
        var foe_name = "";
        if(Netty.isHistoryAttacker(this._data))
            foe_name = this._data.def_name;
        else
            foe_name = this._data.atk_name;
        if(foe_name == "")
            foe_name = LANSTR.nonameteam;
        var txt_name = NumUnit.initLabel(name_floor.width/2, name_floor.height/2, name_floor, 24, foe_name);
        var img_level = NumUnit.initImage(name_floor.x, name_floor.y, resPlist.lv_iron_floor, this);
        var level = Netty.isHistoryAttacker(this._data) ? this._data.def_lv : this._data.atk_lv
        var txt_level = NumUnit.initLabel(img_level.x + 20, img_level.y, this, 24, level, cc.color.BLACK);
        var txt_time = NumUnit.initLabel(img_level.x - img_level.width/2, 20, this, 26, "", null, null, 0,0,0);

        var time_gap = null;
        var gap = (Cache.getServerTime() - this._data.create_time * 1000) / 1000;
        if(gap < 60) {
            time_gap = Math.floor(gap) + LANSTR.secondbefore;
        } else if(gap < 3600) {
            time_gap = Math.floor(gap/60) + LANSTR.minutebefore;
        } else if(gap < 3600*24) {
            time_gap = Math.floor(gap/3600) + LANSTR.hourbefore;
        } else {
            time_gap = LANSTR.onedaybefore;
        }
        txt_time.setString(time_gap);

        // 查看按钮
        var btn_video = NumUnit.initButtonUI(ShadowRes.shadow_check, ShadowRes.shadow_check, this.onVideo, this);
        btn_video.setPosition(820, bg.height/2);
        this.addChild(btn_video);
    },

    onVideo:function() {
        var layer = new Cross3v3NotesView(this._data);
        cc.director.getRunningScene().addChild(layer, 2);
    }
});
/**
 * Created by Administrator on 2014/12/9.
 */
ccui.Layout.extend = cc.Class.extend;

var Cross3v3RankItemRender = ccui.Layout.extend({

    _data : null,

    ctor : function (data, lv) {
        this._super();

        this._data = data;
        this.lv = lv

        var bg = null;

        if(this._data.rank <= 3) {
            bg = NumUnit.initButtonUI("#pvp_panel_" + this._data.rank + ".png", "#pvp_panel_" + this._data.rank + ".png", this.onShow, this);
            NumUnit.initImage(70, bg.height/2, resPlist.rank_floor, this);
            NumUnit.initImage(70, bg.height/2, "#pvp_win_" + this._data.rank + ".png", this);
        } else {
            bg = NumUnit.initButtonUI(resPlist.pvp_panel, resPlist.pvp_panel, this.onShow, this);
            NumUnit.initLabelBMF(70, 75, this, 30, this._data.rank, font.font_rank_fnt);
        }
        bg.anchorX = bg.anchorY = 0;

        bg.scaleX = 0.8
        bg.setPosition(0,0);
        this.addChild(bg);
        this.setSize(cc.size(bg.width * 0.8, bg.height));


        // 头僝
        var icon = NumUnit.initImageTwo(190, bg.height/2, gamePlayer.getIcon(this._data.icon), gamePlayer.getFrame(this._data.icon), this);
        icon.setScale(0.75);

        //var name_floor = NumUnit.initImage(320, bg.height/2, resPlist.rank_name_floor, this, 0, 0);
        var player_name = this._data.player_name;
        if(player_name == "")
            player_name = LANSTR.nonameteam;

        var txt_name = NumUnit.initLabel(320, bg.height/2 + 20, this, 24, player_name);
        var txt_server = NumUnit.initLabel(680, txt_name.y, this, 24, "S" + this._data.server_id, cc.color.WHITE, null, null, null, 1, 0.5);
        var img_level = NumUnit.initImage(320, bg.height/2 - 20, resPlist.lv_iron_floor, this);
        var txt_level = NumUnit.initLabel(img_level.x + 20, img_level.y, this, 24, this._data.player_lv, cc.color.BLACK);
        var txt_guild = NumUnit.initLabel(680, img_level.y, this, 24, this._data.group_name || "", cc.color.WHITE, null, null, null, 1, 0.5);
    },

    onShow:function() {
        EventDispatcher.shared().addListener(SVRCMD.CrossPlayer3v3ArenaInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossPlayer3v3ArenaInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            var detial = new Cross3v3FoeDetial(data.data, this._data);
            cc.director.getRunningScene().addChild(detial, 2);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossPlayer3v3ArenaInfo, [this.lv, this._data.server_id, this._data.fighter_id]);
    }
});

/**
 * Created by Administrator on 2014/12/8.
 *
 * "排行榜"界面
 */
var Cross3v3RankView = BaseLayer.extend({

    _tableView:null,
    _ranks:null,        // 所有排名信息
    _len:0,

    _itemH:106,         // 单个 item 的高度
    gap:8,              // 滚动条间距
    scrollBg : null,
    scroll_W : null,
    scroll_H : null,
    tabName :{
    },

    ctor : function(ranks, myDataInfo, rankList) {
        this._rankLoading=false;
        this.tabName = {}
        this._select = myDataInfo.lv
        this._myDataInfo = myDataInfo
        this._rankList = rankList
        this._ranks = ranks
        this._super();
        this.initTab()
    },

    // 初值数据
    updateData: function(ranks)
    {
        if(this.scrollView)
        {
            this.scrollView.removeFromParent();
            this.scrollView=null;
        }

        if(this._tierLabel){
            for(var t=0;t<this._rankList.length;t++){var tier=this._rankList[t];if(tier.lv==this._select)this._tierLabel.setString("Lv:"+tier.min_lv+"~"+tier.max_lv);}
        }
        this._ranks = [];

        for(var i in ranks) {
            this._ranks.push(ranks[i]);
        }
        // 排序
        this._ranks.sort(function(foe_1,foe_2) {
            if(foe_1.rank < foe_2.rank) {
                return -1;
            } else {
                return 1;
            }
        });

        var scale = 0.8
        var scrollBg = this._scrollBg
        this.scroll_W = (scrollBg.width - 40)*scale;
        this.scroll_H = scrollBg.height - 90;

        var len = this._ranks.length;
        if(len <= 0)
            return;

        var all_itemH = (this._itemH + this.gap) * len;      // 全部 items 的总高度
        if(all_itemH < this.scroll_H)
            all_itemH = this.scroll_H;

        // 创建滚动条
        this.scrollView = ccui.ScrollView.create();
        this.scrollView.setAnchorPoint(cc.p(0.5, 0))
        this.scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        this.scrollView.setSize(cc.size(this.scroll_W, this.scroll_H));
        this.scrollView.setInnerContainerSize(cc.size(this.scroll_W, all_itemH));
        this.scrollView.setPosition(this.scrollBg.x, this.scrollBg.y - this.scrollBg.height / 2);
        this.addChild(this.scrollView, 2);

        for(var i = 0; i < len; i++) {
            var item = new Cross3v3RankItemRender(this._ranks[i], this._select);
            item.setPosition((this.scroll_W - item.width) / 2, all_itemH - this._itemH - (this._itemH + this.gap) * i);
            this.scrollView.addChild(item);
        }
    },

    // 自己数据
    initLayer: function()
    {
        var scale = 0.8
        this.bgScale = scale
        var scrollBg = this.scrollBg = cc.Sprite.create(resPlist.shop_mainpanel);
        scrollBg.x = WINSIZE.width / 2 + 40;
        scrollBg.y = WINSIZE.height / 2 - 20;
        this.addChild(scrollBg, 2);
        scrollBg.scaleX = scale
        scrollBg.scaleY = 1.05
        this._scrollBg = scrollBg

        NumUnit.initImage(scrollBg.width / 2, scrollBg.height - 27, resPlist.pvp_rank_title, scrollBg);
        NumUnit.initBtnClose(scrollBg.x + scrollBg.width *scale / 2 - 10, scrollBg.y + scrollBg.height / 2 - 10, this, this.onClose, 3);

        var x = this.scrollBg.x - this.scrollBg.width/2 * this.bgScale - 60;
        var myInfoNode = cc.Node.create();
        this.addChild(myInfoNode, 2)
        myInfoNode.setPosition(x, this.scrollBg.width/2 + 65)

        var level = this._tierLabel = NumUnit.initLabel(180, 3, myInfoNode, 28, "Lv:" + this._myDataInfo.min_lv + "~" + this._myDataInfo.max_lv, null, null, 0,0,0);
        var txt_rank_my = NumUnit.initImage(400, 2, resPlist.txt_rank_my, myInfoNode, 2, 0);       // 我的排名
        this._txt_rank_my = NumUnit.initLabelBMF(txt_rank_my.x + 97, txt_rank_my.y+10, myInfoNode, 16, this._myDataInfo.cur_rank || "9999", font.font_rank_fnt, 0);

        this.updateData(this._ranks)
    },

    // 页签
    initTab:function() {

        var scroll_W = 154
        var itemH = 74
        var scroll_H = this.scrollBg.height - 50;

        var len = this._ranks.length;


        var all_itemH = (itemH + this.gap) * this._rankList.length;      // 全部 items 的总高度
        if(all_itemH < scroll_H)
            all_itemH = scroll_H;

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        var x = this.scrollBg.x - this.scrollBg.width/2 * this.bgScale - 35;
        scrollView.setPosition(x, this.scrollBg.y - this.scrollBg.height / 2);
        this.addChild(scrollView, 1);

        var offy = 0
        for(var n = 0; n < this._rankList.length; n++)
        {
            var data = this._rankList[n]
            var tag = data.lv
            var btn = NumUnit.initButtonUI(resPlist.tap_up, resPlist.tap_up, this.onTableSelect, this);
            btn.scaleX = -1;
            btn.x = btn.getContentSize().width / 2
            btn.y = all_itemH  - itemH / 2 - (itemH + this.gap) * n
            btn.tag = tag;

            this.tabName[tag] = data.min_lv + "~" + data.max_lv

            var txt = NumUnit.initLabelBlack(btn.x - 5, btn.y, scrollView, Cache.languageConfig.ShopNinja_labelSize, this.tabName[btn.tag], null, null, 110);       // 页签上的文字
            txt.setLocalZOrder(4);

            if(this._select == tag)
            {
                this.addSelectImge(scrollView, btn);

                offy = (itemH + this.gap) * (this._rankList.length - 1 - n)
                offy = offy > (all_itemH - scroll_H) ? all_itemH - scroll_H : offy
            }

            scrollView.addChild(btn);
        }

        var onUpdate = function()
        {

            scrollView.getInnerContainer().setPosition(0, -offy)
        }

        this.scheduleOnce(onUpdate, 0.1);
    },

    addSelectImge: function(node, btn)
    {
        // 选中页签时加一层假的覆盖其上
        this.sprite_select = cc.Sprite.create(resPlist.tap_down);
        this.sprite_select.scaleX = -1
        this.sprite_select.setPosition(btn.getPosition())

        // 页签上的文字
        this.selectedLabel = NumUnit.initLabelBlack(this.sprite_select.x-Cache.languageConfig.ShopNinja_labelDx+10, this.sprite_select.y, node, Cache.languageConfig.ShopNinja_labelSize, this.tabName[this._select], gameColor.gold2, null, 110);
        node.addChild(this.sprite_select, 5);
        this.selectedLabel.setLocalZOrder(6);
    },

    // 选择页签
    onTableSelect:function(btn) {
        if(this._rankLoading || this._select == btn.tag)
            return ;
        this._select = btn.tag;
        this._rankLoading=true;
        this.updateData([]);

        this.sprite_select.setPosition(btn.getPosition())
        this.selectedLabel.setPosition(this.sprite_select.x-Cache.languageConfig.ShopNinja_labelDx+10, this.sprite_select.y)
        this.selectedLabel.setString(this.tabName[this._select])

        // 重新创建页面
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaRank, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaRank);
            Loading.remove();
            this._rankLoading=false;
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            this.updateData(data.data.ranks);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaRank, [this._select]);
    },

    onExit : function() {
        EventDispatcher.shared().removeListenerByDelgate(this);
        if(this._rankLoading)Loading.remove();
        this._rankLoading=false;
        this._ranks = null;
        this._super();
    }
});

/**
 * Created by Administrator on 2014/12/9.
 */

ccui.Layout.extend = cc.Class.extend;

var Cross3v3SetHeroItem = ccui.Layout.extend({

    _hero: null,
    _choosedImg: null,
    _grey: null,

    _team_img_1: null,
    _team_img_2: null,
    _team_img_3: null,
    _team_img_4: null,
    _team_img_5: null,
    _team_img_6: null,
    _team_img_7: null,

    _army_1: [],
    _army_2: [],
    _army_3: [],
    _army_4: [],
    _army_5: [],
    _army_6: [],
    _army_7: [],
    _resTeam :["tean_one", "tean_two", "tean_three", "tean_four", "tean_five", "tean_six", "tean_seven"],

    ctor: function(hero, army_1, army_2, army_3, army_4, army_5, army_6, army_7,select_team, totalTeam) {
        this._super();

        this._hero = hero;
        this._army_1 = army_1;
        this._army_2 = army_2;
        this._army_3 = army_3;
        this._army_4 = army_4;
        this._army_5 = army_5;
        this._army_6 = army_6;
        this._army_7 = army_7;
        this._totalNum = totalTeam

        this.anchorX = this.anchorY = 0.5;

        var icon_id = Hero.getHeroAwakenIconId(this._hero);

        var itemBg = NumUnit.initButtonUI("#head_" + icon_id + ".jpg", "#head_" + icon_id + ".jpg", function() {
            cc.log(this._hero.config.name);
            this.onClickFrame();
        }, this);

        this.setSize(cc.size(itemBg.width, itemBg.height));
        itemBg.setPosition(itemBg.width / 2, itemBg.height / 2);
        this.addChild(itemBg);

        var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, this, 1);
        var txt_lv = NumUnit.initLabel(icon_lv.width / 2, icon_lv.height / 2, icon_lv, 26, this._hero.level);
        icon_lv.scale = 0.8;

        var kuangImg = NumUnit.initImage(itemBg.x, itemBg.y, "#head_quality_" + this._hero.quality.quality + ".png", this);

        var beast = 0
        for (id in this._hero.beasts)
        {
            ++beast;
        }

        if(this._hero.bagate_level && this._hero.bagate_level> 0){
            NumUnit.initImage(kuangImg.width-15, kuangImg.height-15, NumUnit.getBamenSprite(this._hero.bagate_level), kuangImg);
        }
        else{
            NumUnit.initLabelYellow(kuangImg.width - 5, kuangImg.height - 5, kuangImg, 26, Tails.TAILS_NUM[beast], null, null, 0, 0, 1, 1);
        }



        this._grey = cc.Sprite.create();
        this._grey.setTextureRect(cc.rect(0, 0, 114, 114));
        this._grey.setColor(cc.color(0, 0, 0, 0));
        this._grey.setAnchorPoint(cc.p(0, 0));
        this._grey.setPosition(-8, -8);
        this.addNode(this._grey, 2);
        this._grey.setVisible(false);
        this._grey.setOpacity(100);

        for(var i = 0; i < totalTeam; i++)
        {
            var index =i + 1
            this["_team_img_" + index] = NumUnit.initImage(this.width / 2, this.height - 15, ShadowRes[this._resTeam[i]], this);
            this["_team_img_" + index].setVisible(false);
        }

        // this._team_img_1 = NumUnit.initImage(this.width / 2, this.height - 15, ShadowRes.tean_one, this);
        // this._team_img_1.setVisible(false);
        // this._team_img_2 = NumUnit.initImage(this.width / 2, this.height - 15, ShadowRes.tean_two, this);
        // this._team_img_2.setVisible(false);
        // this._team_img_3 = NumUnit.initImage(this.width / 2, this.height - 15, ShadowRes.tean_three, this);
        // this._team_img_3.setVisible(false);

        this._choosedImg = NumUnit.initImage(this.width - 20, this.height / 2 - 20, MapRes.icon_choosed, this);
        this._choosedImg.setVisible(false);

        // 判断是否被三个中当前队伍选中
        var army = this["_army_" + (select_team + 1)]

        if (army)
        {
            for (var i in army)
            {
                if (this._hero.id == army[i].id)
                {
                    this._hero.ischoosed = true;
                    this._choosedImg.setVisible(true);
                }
            }
        }

        // 判断被哪个队伍选中

        for(var n = 0; n < totalTeam; n++)
        {
            var armytemp = this["_army_" + (n + 1)]
            for (var i in armytemp)
            {
                if (this._hero.id == armytemp[i].id)
                {
                    this["_team_img_" + (n+1)].setVisible(true);
                    this._grey.setVisible(true);
                }
            }
        }

        // 切换页签时判断
        for (var i in army)
        {
            if (this._hero.config.id == this._hero.config.id && this._hero.ischoosed)
                this._choosedImg.setVisible(true);
        }
        if (this._hero.ischoosed)
        {
            this._grey.setVisible(true);
            //this._choosedImg.setVisible(true);
        }

        // 更新被item被选中状态
        EventDispatcher.shared().addListener(EventConst.updateHeroChoosedStatus, function(cmd, data) {
            this.updateItemStatus(data);
        }, this);
    },

    onClickFrame: function() {
        EventDispatcher.shared().dispatchEvent(EventConst.chooseHero, [this._hero]);
    },

    updateItemStatus: function(data) {
        var index = data[0];
        var obj = data[1];
        if(obj.id != this._hero.id) return
        //this._hero = obj;

        var army_arr = [];
        for(var n = 0; n < this._totalNum;  n++)
        {
            var id = n + 1
            if (index == n)
            {
                this["_team_img_"+ id].setVisible(false);

                for (var i in this["_army_" + id])
                {
                    army_arr.push(this["_army_" + id][i]);
                }
            } 
        }

        if (obj.ischoosed)
        {
            this._grey.setVisible(true);
            this._choosedImg.setVisible(true);

            this["_team_img_" + (index+1)].setVisible(true);
        }
        else
        {
            this._grey.setVisible(false);
            this._choosedImg.setVisible(false);
        }
    },

    onExit: function() {
        EventDispatcher.shared().removeListener(EventConst.updateHeroChoosedStatus);
        this._super();
    }
});

/**
 * Created by Administrator on 2014/12/8.
 *
 * "防守阵容调整界面"
 */
var Cross3v3SetView = BaseLayer.extend({

    _def_id_arr : null,     // 三组防守阵容Id
    size : null,
    bg : null,
    army_bg : null,
    _select : 0,            // 当前选中页签
    sprite_select : null,   // 页签选中时，加一层图在上面

    hero_arr : null,        // 所获得的hero(根据页签变化)
    scrollView : null,      // 所有忍者列表
    armyScrollView : null,  // 准备战斗队伍列表
    gap : 30,               // 滚动条各元素间距

    army_arr_1 : [],      // 准备战斗队伍一队
    army_arr_2 : [],      // 准备战斗队伍二队
    army_arr_3 : [],    // 准备战斗队伍三队
    army_arr_4 : [],    // 准备战斗队伍四队
    army_arr_5 : [],    // 准备战斗队伍五队
    army_arr_6 : [],    // 准备战斗队伍六队
    army_arr_7 : [],    // 准备战斗队伍七队

    army_index_1 : 0,     // 已进一队战斗队伍的个数
    army_index_2 : 0,     // 已进二队战斗队伍的个数
    army_index_3 : 0,   // 已进三队战斗队伍的个数
    army_index_4 : 0,     // 已进一队战斗队伍的个数
    army_index_5 : 0,     // 已进二队战斗队伍的个数
    army_index_6 : 0,   // 已进三队战斗队伍的个数
    army_index_7 : 0,   // 已进三队战斗队伍的个数

    // 按钮文字
    _team_1 : null,       // 1队
    _team_2 : null,       // 2队
    _team_3 : null,     // 3队
    _team_4 : null,       // 1队
    _team_5 : null,       // 2队
    _team_6 : null,     // 3队
    _team_7 : null,     // 3队



    _team_floor_1 : null,
    _team_floor_2 : null,
    _team_floor_3 : null,
    _team_floor_4 : null,
    _team_floor_5 : null,
    _team_floor_6 : null,
    _team_floor_7 : null,
    _select_team : 0,       // 当前选中队伍

    _next_btn : null,       // 下一步按钮
    _next_btn_txt : null,   // 下一步按钮上文字

    _allPower : null,       // 总战斗力

    tabName:[],

    ctor : function(def_id_arr) {
        this._super();
        this.size = cc.director.getWinSize();

        this.tabName.push(LANSTR.FightEmbattleView_tabName01);
        this.tabName.push(LANSTR.FightEmbattleView_tabName02);
        this.tabName.push(LANSTR.FightEmbattleView_tabName03);
        this.tabName.push(LANSTR.FightEmbattleView_tabName04);

        this._def_id_arr = def_id_arr;

        this.army_arr_1 = [];
        this.army_arr_2 = [];
        this.army_arr_3 = [];
        this.army_arr_4 = [];
        this.army_arr_5 = [];
        this.army_arr_6 = [];
        this.army_arr_7 = [];

        this._teamNum = def_id_arr.length

        for(var n = 0; n < this._teamNum; n++)
        {
            var army = def_id_arr[n]
            var index = n + 1

            // 初始化防守队伍
            if(!army) {
                if(n == 0)
                {
                    var arr = gameArmy.pk_def_str.split(",");
                    for(var i in arr) {
                        var id = Number(arr[i]);
                        for(var j in gamePlayer.getHeros) {
                            if(id == gamePlayer.getHeros[j].id)
                                this.army_arr_1.push(gamePlayer.getHeros[j]);
                        }
                    }
                }
                else
                {
                    this["army_arr_" + index] = []
                }

            } else {
                for(var i in army) {
                    for(var j in gamePlayer.getHeros) {
                        if(army[i] == gamePlayer.getHeros[j].id)
                            this["army_arr_" + index].push(gamePlayer.getHeros[j]);
                    }
                }
            }

        }

        // 初始化防守队伍

        for(var i = 0; i < this._teamNum; i++)
        {
            var index = i + 1
            if(this["army_arr_"+index].length > 5)
                this["army_arr_"+index]= [];
            this["army_index_" + index] = this["army_arr_"+index].length;
        }

        this.init_bg();
        gamePlayer.updateHerosSort();

        this.initNinja();   // 按类型显示忍者
        this.onArmySort();
        this.updateArmy();  // 战斗队伍

        EventDispatcher.shared().addListener(EventConst.chooseHero, function(cmd, data){
            this.onChooseHero(data[0]);
        }, this);
    },

    init_bg : function() {
        this.bg = cc.Sprite.create(MapRes.board_fight_choose);
        this.bg.anchorX = 0.5;
        this.bg.anchorY = 0.5;
        this.bg.x = WINSIZE.width/2 - 30;
        this.bg.y = WINSIZE.height/2 + 80;
        this.addChild(this.bg);

        // 回退按钮
        NumUnit.initBtnBack(50, WINSIZE.height-50, this, this.onClose);

        // 准备作战忍者背景图
        this.army_bg = NumUnit.initImage(this.size.width/2 - 80, 40, MapRes.board_choosed, this);
        for(var j = 0; j < 5; j++) {
            var icon_bg = NumUnit.initImage(this.army_bg.x - 275 + j*137, 48, UiRes.kuang_ninja, this);
            icon_bg.setTag(1004 - j);
            NumUnit.initImage(icon_bg.x, 93, MapRes.board_choosed_frame, this);
        }

        // 页签
        var table_select = cc.Menu.create();
        for(var i = 0; i < MAPCONST.PK_EMBATTLE_TAB_NUM; i++)
        {
            var btn = new cc.MenuItemImage(resPlist.tap_up, resPlist.tap_up, this.onTableSelect, this);
            btn.anchorX = 1;
            btn.x = this.bg.x + this.bg.width/2 + btn.width - 38;
            btn.y = this.bg.y + this.bg.height/2 - 85 * i - 90;
            btn.tag = Hero.TROOP_ALL + i;
            NumUnit.initLabelBlack(btn.width - 30, btn.height / 2, btn, 28, this.tabName[i], null, null, 0, 0, 1);   // 页签上的文字
            table_select.addChild(btn);
        }
        table_select.setPosition(0,0);
        this.addChild(table_select, 0);

        // 选中页签时加一层假的覆盖其上
        this.sprite_select = cc.Sprite.create(resPlist.tap_down);
        this.sprite_select.anchorX = 1;
        this.sprite_select.x = btn.x;
        this.sprite_select.y = this.bg.y + this.bg.height / 2 - 85 * (this._select % 1000) - 90;
        // 页签上的文字
        this.sprite_select.txt = NumUnit.initLabelBlack(this.sprite_select.width - 30, this.sprite_select.height / 2, this.sprite_select, 28, this.tabName[0], gameColor.brown, null, 0, 0, 1);
        this.addChild(this.sprite_select, 2);

        // 左侧队伍页签按钮
        this.initTeamTab()

        // 下一步按钮
        this._next_btn = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, this.onNextStep, this);
        this._next_btn.setPosition(this.size.width - 130, 80);
        this._next_btn_txt = NumUnit.initLabelYellow(this._next_btn.width/2, this._next_btn.height/2, this._next_btn, Cache.languageConfig.ShadowNext_labelSize, LANSTR.ShadowSetView_next);
        var menu_next = cc.Menu.create(this._next_btn);
        menu_next.setPosition(0, 0);
        this.addChild(menu_next);

        // 总战斗力
        this._allPower = NumUnit.initLabel(this._next_btn.x, 150, this, Cache.languageConfig.PkTeamSet_powerSize, LANSTR.PkFoeDetial_power + "\n0");
        this._allPower.setHorizontalAlignment(cc.TEXT_ALIGNMENT_CENTER);
    },


    // 队伍标签
    initTeamTab : function()
    {
        var scroll_W = 200
        var itemH = 90
        var scroll_H = 430;
        var allowH = 50
        var tabgap = 1

        var all_itemH = (itemH + tabgap) * this._teamNum + (allowH+tabgap) * (this._teamNum -1)   // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0.5))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        var x = this.bg.x - this.bg.width/2-5;
        scrollView.setPosition(x, this.bg.y - 70);
        this.addChild(scrollView, 0);

        var posy = all_itemH  - itemH / 2
        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            var btn = NumUnit.initButtonUI(ShadowRes.choose_bg, ShadowRes.choose_bg, this.chooseTeam, this);
            btn.x = btn.getContentSize().width / 2 + 2
            btn.y = posy
            btn.tag = n

            var image = index          
            this["_team_floor_" + index] = NumUnit.initImage(btn.width/2, btn.height/2, ShadowRes["team_floor_" + image], btn);
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index], this["army_index_" + index])
            this["_team_" + index] = NumUnit.initLabelBlack(btn.width/2, btn.height/2, btn, 22, teamOneString);
            this["_team_floor_" + index].setVisible(n==0)

            scrollView.addChild(btn);

            //箭头
            posy = posy - tabgap - itemH
            NumUnit.initImage(btn.x, posy + 20, ShadowRes.next_arrows, scrollView);

            posy = posy - tabgap - allowH
        }

        this._scrollView = scrollView
    },

    updateScoll : function()
    {
        if(!this._scrollView) return
        var scroll_W = 200
        var itemH = 90
        var scroll_H = 380;
        var allowH = 50
        var tabgap = 1
        var all_itemH = (itemH + tabgap) * this._teamNum + (allowH+tabgap) * (this._teamNum -1)   // 全部 items 的总高度

        var offy = (itemH + tabgap +allowH) * (this._teamNum - 1 - this._select_team)
        offy = offy > (all_itemH - scroll_H) ? all_itemH - scroll_H : offy

        var onUpdate = function()
        {

            this._scrollView.getInnerContainer().setPosition(0, -offy)
        }

        this.scheduleOnce(onUpdate, 0.02);
    },


    chooseTeam : function (btn) {
        if(this._select_team == btn.tag)
            return;

        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            this["_team_floor_" + index].setVisible(false) 
        }

        this._select_team = btn.tag;
        this["_team_floor_" + (this._select_team+1)].setVisible(true)
        var str = (this._select_team + 1) == this._teamNum ? LANSTR.ShadowSetView_sure : LANSTR.ShadowSetView_next
        this._next_btn_txt.setString(str);

        this.initNinja();
        // 更新战斗队伍
        this.onArmySort();
        this.updateArmy();
    },

    onNextStep : function () {
        for(var n = 0; n < this._teamNum; n++)
        {
            var index = n + 1
            this["_team_floor_" + index].setVisible(false) 
        }

        if(this._select_team != this._teamNum - 1)
        {
            this._select_team = this._select_team + 1;
            this.initNinja();
            // 更新战斗队伍
            this.updateArmy();

            this.updateScoll()

            var index = this._select_team + 1
            this["_team_floor_" + index].setVisible(true);


            if(this._select_team == this._teamNum - 1)
            {
                this._next_btn_txt.setString(LANSTR.ShadowSetView_sure);
            }
        }
        else
        {
            var index = this._select_team + 1
            this["_team_floor_" + index].setVisible(true);

            for(var n = 0; n < this._teamNum; n++)
            {
                var index = n + 1
                var army = this["army_arr_" + index]
                if(army.length <= 0)
                {
                    NumUnit.prompts(LANSTR["ShadowSetView_"+ index + "duimeiren"]);
                    return
                }
            }

            // 回到影之竞技场主界面
            var heroIdsList = []

            for(var n = 0; n < this._teamNum; n++)
            {
                heroIdsList[n] = ""
                var army_arr = this["army_arr_" + (n+1)]
                for(var i in army_arr) {
                    if(i == (army_arr.length-1))
                        heroIdsList[n] += army_arr[i].config.id;
                    else
                        heroIdsList[n] += army_arr[i].config.id + ",";
                }
            }


            EventDispatcher.shared().addListener(SVRCMD.CrossSet3v3ArenaLineup, function (cmd, data) {
                EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossSet3v3ArenaLineup);
                Loading.remove();
                var errorcode = pkgReader.getPkgError(data);
                if(errorcode) {
                    return;
                }
                EventDispatcher.shared().dispatchEvent(EventConst.updateCross3v3Def, heroIdsList);
                this.onClose();
            }, this);

            Loading.add();
            Netty.shared().sendPackage(SVRCMD.CrossSet3v3ArenaLineup, [2, heroIdsList[0], heroIdsList[1], heroIdsList[2]]);
        }
    },

    initNinja : function () {
        // 忍者
        this.hero_arr = [];
        var arr_getHero = [];
        for(var i in gamePlayer.getHeros) {     // 玩家自己的英雄
            if((this._select == Hero.TROOP_ALL) || (this._select == gamePlayer.getHeros[i].config.type)) {
                if (gamePlayer.getHeros[i].has_awake) arr_getHero.push(gamePlayer.getHeros[i]);
            }
        }

        // 避免受其他战斗模块选英雄后改变英雄选中状态影响
        for(var i in arr_getHero) {
            arr_getHero[i].ischoosed = false;
            var index = this._select_team + 1
            for(var j in this["army_arr" +index])
            {
                if(arr_getHero[i].id == this["army_arr" +index][j].id) {
                    arr_getHero[i].ischoosed = true;
                }
            }
        }
        this.onSortHero(arr_getHero);

        // 切换页签时先删除之前的
        if(this.scrollView) {
            this.scrollView.removeFromParent();
            this.scrollView = null;
        }

        this.scrollView = ccui.ScrollView.create();
        this.scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        this.scrollView.setTouchEnabled(true);
        this.scrollView.setSize(cc.size(700, 370));
        this.scrollView.x = this.bg.x - this.scrollView.width/2;
        this.scrollView.y = this.scrollView.height/2 + 30;
        this.addChild(this.scrollView);

        var innerWidth = this.scrollView.width;
        var innerHeight = (parseInt(arr_getHero.length / 5) + 1) * (100 + this.gap);
        this.scrollView.setInnerContainerSize(cc.size(innerWidth, innerHeight));

        for(var j = 0; j < arr_getHero.length; j++)
        {
            var item = new Cross3v3SetHeroItem(arr_getHero[j], this.army_arr_1, this.army_arr_2, this.army_arr_3, this.army_arr_4, this.army_arr_5, this.army_arr_6, this.army_arr_7, this._select_team, this._teamNum);
            item.x = innerWidth/2 - (item.width + this.gap) * (2 - j%5);
            item.y = this.scrollView.getInnerContainerSize().height - item.height/2 - (item.height + this.gap) * parseInt(j/5) - this.gap/2;
            this.hero_arr.push(item);
            this.scrollView.addChild(this.hero_arr[j]);
        }
    },

    // 英雄按先品质、后等级、最后id排列
    onSortHero : function(arr) {
        arr.sort(function(a, b){
            if(a.quality.quality < b.quality.quality)
                return 1;
            else if(a.quality.quality > b.quality.quality)
                return -1;
            else {
                if(a.level < b.level)
                    return 1;
                else if(a.level > b.level)
                    return -1;
                else {
                    if(a.config.id < b.config.id)
                        return -1;
                    else
                        return 1;
                }
            }
        });

        return arr;
    },

    // 选择页签
    onTableSelect:function(btn) {
        if (this._select == btn.tag)
            return;
        this._select = btn.tag;
        this.initNinja();
        this.sprite_select.y = this.bg.y + this.bg.height / 2 - 85 * (this._select) - 90;
        this.sprite_select.txt.setString(this.tabName[this._select]);
        cc.log("切页" + btn.tag);
    },

    // 更新战斗队伍
    updateArmy : function () {
        if(this.armyScrollView)
            this.armyScrollView.removeFromParent();

        this.armyScrollView = ccui.ScrollView.create();
        this.armyScrollView.setDirection(ccui.ScrollView.DIR_HORIZONTAL);
        this.armyScrollView.setTouchEnabled(true);
        this.armyScrollView.setAnchorPoint(cc.p(0, 0));
        this.armyScrollView.setSize(cc.size(750, 180));
        this.armyScrollView.setPosition(this.army_bg.x - this.army_bg.width/2 + 30, this.army_bg.y - 35);
        this.addChild(this.armyScrollView);

        var innerWidth = this.armyScrollView.width;
        var innerHeight = this.armyScrollView.height;
        this.armyScrollView.setInnerContainerSize(cc.size(innerWidth, innerHeight));

        var army_arr = this["army_arr_" + (this._select_team+1)]

        var power = 0;
        for(var i = 0; i < army_arr.length; i++)
        {
            var frame = this.getChildByTag(1000 + i);
            var item = new FightArmyHeroItem(army_arr, i);
            item.setAnchorPoint(cc.p(0,0.5));
            item.x = 8 + (4-i) * 137;
            item.y = this.armyScrollView.height / 2
            this.armyScrollView.addChild(item);
            power += army_arr[i].getPower();
        }

        this._allPower.setString(LANSTR.PkFoeDetial_power + "\n" + power);
    },

    // 选择忍者
    onChooseHero : function (data) {
       var army_arr = [];          // 当前队伍
        var army_other_arr = [];    // 其余队伍

        var index = this._select_team + 1
        army_arr = this["army_arr_" + index];
        //army_other_arr = this.army_arr_2.slice(0);

        for(var i = 0; i < this._teamNum; i++)
        {
            if(i != this._select_team)
            {
                var army = this["army_arr_"+(i+1)]
                for(var n in army) {
                    army_other_arr.push(army[n]);
                }
            }
        }

        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {    // 选择相同忍者
                // 从战斗队伍飞到选择区域
                this.flyBackEffect(data);
                return;
            } else if(army_arr[i].config.id == data.config.id) {
                NumUnit.prompts(LANSTR.FightEmbattleView_notongshishangchang);
                return;
            }
        }

        for(var i in army_other_arr) {
            if(army_other_arr[i].config.id == data.config.id) {
                NumUnit.prompts(LANSTR.ShadowSetView_notchooseotherarmy);
                return;
            }
        }

        if(this["army_index_" + index] >= 5)
        {
            NumUnit.prompts(LANSTR.ShadowSetView_onlyfive);
            return;
        }

        this["army_index_" + index]++;

       
        for(var i = 0; i < this._teamNum; i++)
        {
            var index = i + 1
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index], this["army_index_" + index]);
            this["_team_"+index].setString(teamOneString)
        }

        data.ischoosed = true;
        army_arr.push(data)

      
        this.onArmySort();
        EventDispatcher.shared().dispatchEvent(EventConst.updateHeroChoosedStatus, [this._select_team, data]);

        // 忍者飞到战斗队伍效果
        this.enterArmyEffect(data);
    },

    // 忍者飞到战斗队伍效果
    enterArmyEffect : function(data) {
        // 计算出起始点
        var obj = null;
        for(var i in this.hero_arr) {
            if(data.id == this.hero_arr[i]._hero.id){
                obj = this.hero_arr[i];
            }
        }
        var star_pos = obj.convertToWorldSpaceAR(cc.p(0.5, 0.5));
        var icon_id = Hero.getHeroAwakenIconId(data);
        var img = NumUnit.initImageTwo(star_pos.x, star_pos.y, "#head_" + icon_id + ".jpg", "#head_quality_" + data.quality.quality + ".png", this, 10);
        var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, img, 1);
        var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, data.level);
        icon_lv.scale = 0.8;
        if(data.id > Hero.Hire_ID_BASE) {
            NumUnit.initImage(icon_lv.x + 20, img.height - 20, UiRes.icon_hire, img, 1);
        }

        var army_arr = this["army_arr_" + (this._select_team + 1)]

        var index = null;
        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {
                index = i;
            }
        }

        // 计算出终点
        var _this = this;
        var end_pos = {x:this.army_bg.x - 275 + (4 - index)*137, y:93};
        var action = cc.MoveTo.create(0.15, cc.p(end_pos.x, end_pos.y));
        img.runAction(cc.Sequence.create(action, cc.CallFunc.create(function(){
            img.removeFromParent();
            img = null;

            _this.updateArmy();
        }, this)));
    },

    // 从战斗队伍飞到选择区域
    flyBackEffect : function(data) {
        var army_arr = this["army_arr_" + (this._select_team + 1)]

        // 起始点
        var index = null;
        for(var i in army_arr) {
            if(army_arr[i].id == data.id) {
                index = i;
            }
        }
        var star_pos = {x:this.army_bg.x - 275 + (4 - index)*137, y:93};
        var icon_id = Hero.getHeroAwakenIconId(data);
        var img = NumUnit.initImageTwo(star_pos.x, star_pos.y, "#head_" + icon_id + ".jpg", "#head_quality_" + data.quality.quality + ".png", this, 10);
        img.setCascadeOpacityEnabled(true);
        var icon_lv = NumUnit.initImage(10, 10, UiRes.team_level, img, 1);
        icon_lv.setCascadeOpacityEnabled(true);
        var txt_lv = NumUnit.initLabel(icon_lv.width/2, icon_lv.height/2, icon_lv, 26, data.level);
        icon_lv.scale = 0.8;
        if(data.id > Hero.Hire_ID_BASE) {
            NumUnit.initImage(icon_lv.x + 20, img.height - 20, UiRes.icon_hire, img, 1);
        }

        // 获取完起始点后更新作战队伍
        data.ischoosed = false;
    
        for(var i in army_arr) {
            if (army_arr[i].id == data.id) {
                army_arr.splice(i, 1);
                this["army_index_"+(this._select_team + 1)]--;
            }
        }

        for(var i = 0; i < this._teamNum; i++)
        {
            var index1 = i + 1
            var teamOneString = cc.formatStr(LANSTR["ShadowSetView_team" + index1], this["army_index_" + index1]);
            this["_team_"+index1].setString(teamOneString)
        }

        this.onArmySort();
        this.updateArmy();
        EventDispatcher.shared().dispatchEvent(EventConst.updateHeroChoosedStatus, [this._select_team, data]);

        // 终点
        var obj = null;
        var end_pos = null;
        for(var i in this.hero_arr) {
            if(this.hero_arr[i]._hero.id == data.id) {
                obj = this.hero_arr[i];
            }
        }
        if(obj)
            end_pos = obj.convertToWorldSpaceAR(cc.p(0.5, 0.5));
        else
            end_pos = {x:WINSIZE.width/2, y:WINSIZE.height/2};

        var action = cc.MoveTo.create(0.3, cc.p(end_pos.x, end_pos.y));
        var action1 = cc.FadeOut.create(0.15);
        img.runAction(action1);
        img.runAction(cc.Sequence.create(action, cc.CallFunc.create(function(){
            img.removeFromParent();
            img = null;

        }, this)));
    },

    // 战斗队伍忍者排序
    onArmySort : function () {
        var army_arr = this["army_arr_" + (this._select_team + 1)]
        army_arr.sort(function(a, b){
                if(Config.skill[a.config.id].getValByKey("target_point") > Config.skill[b.config.id].getValByKey("target_point")){
                    return 1;
                }else if(Config.skill[a.config.id].getValByKey("target_point") < Config.skill[b.config.id].getValByKey("target_point")){
                    return -1;
                }else{
                    return a.config.id - b.config.id;
                }
        });
    },

    onExit : function () {
        for(var i = 0; i < this.hero_arr.length; i++)
        {
            this.hero_arr[i]._hero.ischoosed = false;
        }
        EventDispatcher.shared().removeListener(EventConst.chooseHero);
        this.army_arr_1 = [];
        this.army_arr_2 = [];
        this.army_arr_3 = [];
        this._super();
    }
});
/**
 * Created by Administrator on 2014/12/8.
 *
 * "影之竞技场" 界面
 */
var Cross3v3View = BaseLayer.extend({

    _targe : null,
    _reward_hourly : null,  // 当前排名可累计数值
    _reward_total : null,   // 累计可以领取奖励数值

    _txt_remain:null,       // 剩余次数文字
    _txt_times:null,        // 挑战次数文本
    _txt_time_cold:null,    // 冷却时间文本
    _txt_pk_again:null,     // 可再次挑战
    _img_stone_clear:null,  // 宝石图－重置
    _txt_stone_clear:null,  // 宝石花费－重置
    _btn_clear:null,        // 重置按钮

    _txt_buy:null,          // 花费文字
    _img_stone_buy:null,    // 宝石图－购买
    _txt_stone_cost:null,   // 宝石花费－购买
    _txt_times_buy:null,    // 购买次数
    _btn_buy:null,          // 购买按钮

    _defend_bg : null,      // 防守阵容底

    _def_id_arr : [],       // 防守阵容id

    _myDataInfo : null,     // 竞技场个人信息
    _myRank : null,         // 当前排名
    _fightCount : null,     // 挑战次数

    ctor:function(targe, rankList) {
        this._super();

        this._targe = targe;
        this._def_id_arr = [];
        this._rankList = rankList

        MAINSCENE.currentViewStatus = MAINSCENE.CROSS_SHADOW;
    },

    addRes:function() {
        this._super(res_shadow);
    },

    initLayer:function() {
        this._super();

        var bg = this._bg = NumUnit.initImage(WINSIZE.width/2, WINSIZE.height/2 - 20, MapRes.Map_fightgo_bg, this);
        var di = NumUnit.initImage(bg.width/2, bg.height - 55, MapRes.intro_bg, bg, 1);
        di.setScaleY(2.1);
        NumUnit.initBtnBack(50, WINSIZE.height-50, this, this.onClose, 3);

        // 获取个人信息
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaInfo, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            this._myDataInfo = data.data;
            this._myRank = data.data.rank.rank;
            this._fightCount = data.data.fightCount;
            this._teamNum = this._myDataInfo.team_num

            // 显示防守阵容
            gamePlayer.updateHerosSort();
            // var arr1 = [];
            // var arr2 = [];
            // var arr3 = [];
            // var len1 = 5;
            // var len2 = 10;
            // var len3 = 15;
            // if(gamePlayer.getHeros.length <= 5) {
            //     len1 = gamePlayer.getHeros.length;
            //     len2 = 0;
            //     len3 = 0;
            // } else if(gamePlayer.getHeros.length > 5 && gamePlayer.getHeros.length <= 10) {
            //     len1 = 5;
            //     len2 = gamePlayer.getHeros.length;
            //     len3 = 0;
            // } else if(gamePlayer.getHeros.length > 10 && gamePlayer.getHeros.length <= 15) {
            //     len1 = 5;
            //     len2 = 10;
            //     len3 = gamePlayer.getHeros.length;
            // }

            // for(var i = 0; i < len1; i++) {
            //     arr1.push(gamePlayer.getHeros[i].config.id);
            // }
            // for(var i = 5; i < len2; i++) {
            //     arr2.push(gamePlayer.getHeros[i].config.id);
            // }
            // for(var i = 10; i < len3; i++) {
            //     arr3.push(gamePlayer.getHeros[i].config.id);
            // }

            // 便利防守阵容Id
            // var def_heros_1 = null;
            // var def_heros_2 = null;
            // var def_heros_3 = null;
            // var arrId1 = [];
            // var arrId2 = [];
            // var arrId3 = [];

            for(var n = 0; n < this._teamNum; n++)
            {
                var index = n + 1
                var def = data.data.rank["def_heros_" + index]
                if(def.length > 0)
                {
                    var def_heros_1 = JSON.parse(def);
                    var arrId1 = [];
                    for(var i in def_heros_1) {
                        arrId1.push(def_heros_1[i].hero_id);
                    }
                    this._def_id_arr.push(arrId1);
                } else  {
                    var arr1 = [];
                    var hero = gamePlayer.getHeros[n]
                    if(hero) arr1.push(hero.config.id)
                    this._def_id_arr.push(arr1);
                }

            }

            // if(data.data.rank.def_heros_1.length > 0)
            // {
            //     def_heros_1 = JSON.parse(data.data.rank.def_heros_1);
            //     for(var i in def_heros_1) {
            //         arrId1.push(def_heros_1[i].hero_id);
            //     }
            //     this._def_id_arr.push(arrId1);
            // } else  {
            //     this._def_id_arr.push(arr1);
            // }

            // if(data.data.rank.def_heros_2.length > 0)
            // {
            //     def_heros_2 = JSON.parse(data.data.rank.def_heros_2);
            //     for(var i in def_heros_2) {
            //         arrId2.push(def_heros_2[i].hero_id);
            //     }
            //     this._def_id_arr.push(arrId2);
            // } else {
            //     this._def_id_arr.push(arr2);
            // }

            // if(data.data.rank.def_heros_3.length > 0)
            // {
            //     def_heros_3 = JSON.parse(data.data.rank.def_heros_3);
            //     for(var i in def_heros_3) {
            //         arrId3.push(def_heros_3[i].hero_id);
            //     }
            //     this._def_id_arr.push(arrId3);
            // } else {
            //     this._def_id_arr.push(arr3);
            // }

            // 若初始没有防守阵容 则告诉服务器设置防守阵容
            if(data.data.rank.def_heros_1.length == 0)
            {
                var heroIdsList = []

                for(var n = 0; n < this._teamNum; n++)
                {
                    var heroIds = ""
                    for(var i in this._def_id_arr[n])
                    {
                        if(i == (this._def_id_arr[n].length-1))
                            heroIds += this._def_id_arr[n][i];
                        else
                            heroIds += this._def_id_arr[n][i] + ",";
                    }

                    heroIdsList[n] = heroIds
                }


                // for(var i in this._def_id_arr[0])
                // {
                //     if(i == (this._def_id_arr[0].length-1))
                //         heroIds1 += this._def_id_arr[0][i];
                //     else
                //         heroIds1 += this._def_id_arr[0][i] + ",";
                // }
                // for(var i in this._def_id_arr[1])
                // {
                //     if(i == (this._def_id_arr[1].length-1))
                //         heroIds2 += this._def_id_arr[1][i];
                //     else
                //         heroIds2 += this._def_id_arr[1][i] + ",";
                // }
                // for(var i in this._def_id_arr[2])
                // {
                //     if(i == (this._def_id_arr[2].length-1))
                //         heroIds3 += this._def_id_arr[2][i];
                //     else
                //         heroIds3 += this._def_id_arr[2][i] + ",";
                // }
                Netty.shared().sendPackage(SVRCMD.CrossSet3v3ArenaLineup, [2, heroIdsList[0], heroIdsList[1], heroIdsList[2]]);
            }

            this.initBg();

            this.isCooling = false;
            if(data.data.fightCount < 5) {
                var allTime = (Cache.getServerTime() - data.data.lastFightTime * 1000) / 1000;
                if(data.data.lastFightTime > 0 && allTime < PkView.TIME_COLD) {
                    this.isCooling = true;
                    this.schedule(this.timeRunning, 1.0);
                }
            } else {
                this._txt_times[0].setString(0);
                this._txt_time_cold.visible = false;
                this._txt_pk_again.visible = false;
                this._img_stone_clear.visible = false;
                this._txt_stone_clear.visible = false;
                this._btn_clear.visible = false;
            }

            // 获取购买次数
            this.updateBuyTimes();

        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaInfo, []);
    },

    // 获取购买次数
    updateBuyTimes:function() {
        var _this = this;
        EventDispatcher.shared().addListener(SVRCMD.DailyGet, function(cmd, data) {
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }
            if(data.data.key != "PLAYER_GOODS2_COUNT_ID_21001") return;
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.DailyGet);

            var count = data.data["value"];
            _this._buyCount = count;

            _this._good = Config.goods2[21001][count + 1];
            if (!_this._good)
                _this._good = Config.goods2[21001][count];

            _this._txt_stone_cost.setString(_this._good.price);

            // 购买次数用完，不显示
            if(count >= 5) {
                _this._txt_buy.visible = false;
                _this._img_stone_buy.visible = false;
                _this._txt_stone_cost.visible = false;
                _this._txt_times_buy.visible = false;
                _this._btn_buy.visible = false;
            } else if(_this._fightCount >= 5){
                _this._txt_buy.visible = true;
                _this._img_stone_buy.visible = true;
                _this._txt_stone_cost.visible = true;
                _this._txt_times_buy.visible = true;
                _this._btn_buy.visible = true;
            }
        }, this);

        Netty.shared().sendPackage(SVRCMD.DailyGet, ["PLAYER_GOODS2_COUNT_ID_21001"]);
    },

    initBg:function() {
        var txt_rank_my = NumUnit.initImage(25, this._bg.height - 55, resPlist.txt_rank_my, this._bg, 2, 0);       // 我的排名

        this._txt_rank_my = NumUnit.initLabelBMF(txt_rank_my.x + 100, txt_rank_my.y+15, this._bg, 24, this._myRank, font.font_rank_fnt, 0);
        this._txt_rank_my.setLocalZOrder(2);
        if(this._myRank < 1000)
            this._txt_rank_my.x = txt_rank_my.x + 120;

        var btn_explain = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onExplain, this);
        btn_explain.setPosition(405, txt_rank_my.y);
        NumUnit.initLabelWithStrParser(btn_explain.width/2, btn_explain.height/2, btn_explain,LANSTR.PkView_explain,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var btn_rank = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onPkRank, this);
        btn_rank.setPosition(btn_explain.x + 130, btn_explain.y);
        NumUnit.initLabelWithStrParser(btn_rank.width/2, btn_rank.height/2, btn_rank,LANSTR.PkView_rank,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var btn_fight_notes = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onFightNotes, this);
        btn_fight_notes.setPosition(btn_rank.x + 130, btn_explain.y);
        NumUnit.initLabelWithStrParser(btn_fight_notes.width/2, btn_fight_notes.height/2, btn_fight_notes,LANSTR.PkView_notes,null,null, null,null, null,null,null, gameColor.btn_yellow,3);

        var menu = cc.Menu.create(btn_explain, btn_rank, btn_fight_notes);
        menu.setPosition(0,0);
        this._bg.addChild(menu, 3);

        this._txt_remain = NumUnit.initImage(this._bg.width - 100, this._bg.y + 130, resPlist.txt_last_time, this._bg, 2);
        this._txt_times = NumUnit.initLabelTwoColor(this._txt_remain.x - 15, this._txt_remain.y - 60, this._bg, 26, (5-this._fightCount), cc.color.WHITE, "/5", cc.color.WHITE);
        this._txt_time_cold = NumUnit.initLabel(this._txt_remain.x, this._txt_remain.y - 70, this._bg, 22, LANSTR.PkView_10after, cc.color.RED);
        this._txt_pk_again = NumUnit.initLabel(this._txt_remain.x, this._txt_remain.y - 100, this._bg, 22, LANSTR.PkView_pkagain, cc.color.WHITE);
        this._img_stone_clear = NumUnit.initImage(this._txt_remain.x - 60, this._txt_remain.y - 150, UiRes.icon_money, this._bg);
        this._img_stone_clear.scaleX = this._img_stone_clear.scaleY = 0.6;
        this._txt_stone_clear = NumUnit.initLabel(this._img_stone_clear.x + 20, this._img_stone_clear.y, this._bg, 22, ConfigGlobalVar.CS_3V3_ARENA_CD_COST_STONE, null, null, 0,0,0);
        this._btn_clear = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onClear, this);
        this._btn_clear.setPosition(this._img_stone_clear.x + 100, this._img_stone_clear.y);
        NumUnit.initLabelYellow(this._btn_clear.width/2, this._btn_clear.height/2, this._btn_clear, 26, LANSTR.PkView_chongzhi);
        this._btn_clear.scaleX = this._btn_clear.scaleY = 0.7;

        this._txt_time_cold.visible = false;
        this._txt_pk_again.visible = false;
        this._img_stone_clear.visible = false;
        this._txt_stone_clear.visible = false;
        this._btn_clear.visible = false;

        this._txt_buy = NumUnit.initLabel(this._txt_remain.x - 35, this._txt_remain.y - 90, this._bg, 22, LANSTR.PkView_cost);
        this._img_stone_buy = NumUnit.initImage(this._txt_buy.x + 45, this._txt_buy.y, UiRes.icon_money, this._bg);
        this._img_stone_buy.scaleX = this._img_stone_buy.scaleY = 0.5;
        this._txt_stone_cost = NumUnit.initLabel(this._txt_buy.x + 70, this._txt_buy.y, this._bg, 22, "", null, null, 0,0,0);
        var timesBuyString = cc.formatStr(LANSTR.ShadowView_timesbuy, Config.goods2[21001][1].value);
        this._txt_times_buy = NumUnit.initLabel(this._txt_remain.x, this._txt_buy.y - 30, this._bg, 22, timesBuyString);
        this._btn_buy = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.onBuy, this);
        this._btn_buy.setPosition(this._txt_remain.x, this._txt_buy.y - 70);
        NumUnit.initLabelYellow(this._btn_buy.width/2, this._btn_buy.height/2, this._btn_buy, 26, LANSTR.PkView_buy);
        this._btn_buy.scaleX = this._btn_buy.scaleY = 0.7;

        this._txt_buy.visible = false;
        this._img_stone_buy.visible = false;
        this._txt_stone_cost.visible = false;
        this._txt_times_buy.visible = false;
        this._btn_buy.visible = false;

        var menu_time = cc.Menu.create(this._btn_clear, this._btn_buy);
        menu_time.setPosition(0,0);
        this._bg.addChild(menu_time, 3);

        // 挑战
        var challenge_btn = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.toChallenge, this);
        challenge_btn.setPosition(this._txt_remain.x, this._btn_buy.y - 65);
        NumUnit.initLabelWithStrParser(challenge_btn.width/2, challenge_btn.height/2, challenge_btn, LANSTR.ShadowView_challenge, null,null,null, 0,0,0.5,0.5, gameColor.btn_yellow, 3);
        var menu_challenge = cc.Menu.create(challenge_btn);
        menu_challenge.setPosition(0, 0);
        this._bg.addChild(menu_challenge, 3);

        // 防守阵容
        this._defend_bg = NumUnit.initScale9Sprite(this._bg.x + 20, this._bg.y - 40, 540, 420, this, 14, 2);
        var defend_txt = NumUnit.initImage(80, this._defend_bg.y + 110, resPlist.txt_def_team, this._defend_bg);

        var adjust_btn = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, this.toAdjust, this);
        adjust_btn.setPosition(450, defend_txt.y);
        NumUnit.initLabelWithStrParser(adjust_btn.width/2, adjust_btn.height/2, adjust_btn, LANSTR.ShadowView_tiaozheng, null,null,null, 0,0,0.5,0.5, gameColor.btn_yellow, 3);
        var menu_adjust = cc.Menu.create(adjust_btn);
        menu_adjust.setPosition(0, 0);
        this._defend_bg.addChild(menu_adjust);

        // var sprite = cc.Sprite.create();
        // this._defend_bg.addChild(sprite);

        // for(var i = 0; i < 3; i++) {
        //     var item = new Cross3v3DefendItemRender(i, this._def_id_arr[i]);
        //     sprite.addChild(item);
        //     item.x = this._defend_bg.width/2;
        //     item.y = this._defend_bg.height - 140 - i * 105;
        // }
        // 防守阵容
        this.updateDef()

        // 监听自己防守阵容
        EventDispatcher.shared().addListener(EventConst.updateCross3v3Def, function (cmd, data) {

            // var sprite = cc.Sprite.create();
            // this._defend_bg.addChild(sprite);

            // var def_id_arr = [];
            // var def_id_1 = data[0].split(",");
            // var def_id_2 = data[1].split(",");
            // var def_id_3 = data[2].split(",");
            // def_id_arr.push(def_id_1);
            // def_id_arr.push(def_id_2);
            // def_id_arr.push(def_id_3);

            // for(var i = 0; i < 3; i++) {
            //     var item = new Cross3v3DefendItemRender(i, def_id_arr[i]);
            //     sprite.addChild(item);
            //     item.x = this._defend_bg.width/2;
            //     item.y = this._defend_bg.height - 140 - i * 105;
            // }

            var def_id_arr = [];
            for(var n = 0; n < this._teamNum; n++)
            {
                var def_id = data[n].split(",");
                def_id_arr.push(def_id)
            }
            this._def_id_arr = def_id_arr;
            this.updateDef()
        }, this);
    },

    updateDef:function()
    {

        if(this._scroview)
        {
            this._scroview.removeFromParent()
        }
        var scroll_W = this._defend_bg.width - 30
        var itemH = 104
        var scroll_H = this._defend_bg.height - 100;
        var tabgap = 0

        var all_itemH = (itemH + tabgap) * this._teamNum - tabgap  // 全部 items 的总高度

        // 创建滚动条
        var scrollView = ccui.ScrollView.create();
        scrollView.setAnchorPoint(cc.p(0.5, 0))
        scrollView.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scrollView.setSize(cc.size(scroll_W, scroll_H));
        scrollView.setInnerContainerSize(cc.size(scroll_W, all_itemH));
        scrollView.setPosition(this._defend_bg.width/2, 10);
        this._defend_bg.addChild(scrollView);

        var x = scroll_W / 2
        var posy = all_itemH  - itemH / 2
        for(var n = 0; n < this._teamNum; n++)
        {
            var item = new Cross3v3DefendItemRender(n, this._def_id_arr[n]);
            item.x = x
            item.y = posy
            posy = posy - tabgap - itemH
            scrollView.addChild(item);
        }

        this._scroview = scrollView
    },

    // 重置
    onClear:function() {
        if(gamePlayer.stone < ConfigGlobalVar.CS_3V3_ARENA_CD_COST_STONE) {
            NumUnit.prompts(LANSTR.PkView_zuanshibuzu);
            return ;
        }
        EventDispatcher.shared().addListener(SVRCMD.CrossClear3v3ArenaFightCD, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossClear3v3ArenaFightCD);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            if (this._myDataInfo) this._myDataInfo.lastFightTime = 0;
            this.clearCooling();
            this.getPlayerInfo(); // 刷新
            NumUnit.prompts(LANSTR.PkView_chongzhichenggong);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossClear3v3ArenaFightCD, []);
    },

    // 购买
    onBuy:function() {
        if(gamePlayer.getPrice(this._good.price_type) < this._good.price) {
            NumUnit.prompts(ConfigGoods2.getPriceName(this._good.price_type) + LANSTR.PkView_buzu);
            return ;
        }
        if(this._buyCount >= 5) {
            NumUnit.prompts(LANSTR.PKView_jrgmcsym);
            return;
        }

        EventDispatcher.shared().addListener(SVRCMD.BuyGoods2, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.BuyGoods2);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode) {
                return;
            }

            this.getPlayerInfo(); // 刷新
            NumUnit.prompts(LANSTR.PkView_buyok);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.BuyGoods2, [21001]);
    },

    // 每秒运行
    clearCooling:function() {
        this.unschedule(this.timeRunning);
        this.isCooling = false;
        this._txt_time_cold.visible = false;
        this._txt_pk_again.visible = false;
        this._img_stone_clear.visible = false;
        this._txt_stone_clear.visible = false;
        this._btn_clear.visible = false;
    },

    timeRunning:function() {
        if (!this._myDataInfo || !this._myDataInfo.lastFightTime) {
            this.clearCooling();
            return;
        }
        var allTime = Math.round((Cache.getServerTime() - this._myDataInfo.lastFightTime * 1000) / 1000);

        this._txt_time_cold.setString(NumUnit.getTimeString(PkView.TIME_COLD - allTime) + LANSTR.PkView_hou);
        if(!this._txt_time_cold.visible) {
            this._txt_time_cold.visible = true;
            this._txt_pk_again.visible = true;
            this._img_stone_clear.visible = true;
            this._txt_stone_clear.visible = true;
            this._btn_clear.visible = true;
        }

        if(allTime >= PkView.TIME_COLD) {
            this.unschedule(this.timeRunning);
            this._txt_time_cold.visible = false;
            this._txt_pk_again.visible = false;
            this._img_stone_clear.visible = false;
            this._txt_stone_clear.visible = false;
            this._btn_clear.visible = false;

            this.isCooling = false;
        }
    },

    // 获取玩家信息
    getPlayerInfo:function() {
        // 获取个人信息
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaInfo, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaInfo);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            this._myDataInfo = data.data;
            this._myRank = data.data.rank.rank;
            this._fightCount = data.data.fightCount;

            this.unschedule(this.timeRunning);

            this._txt_times[0].setString(5 - data.data.fightCount);
            this._txt_rank_my.setString(data.data.rank.rank);

            this._txt_times[0].visible = true;
            this._txt_times[1].visible = true;

            this._txt_time_cold.visible = false;
            this._txt_pk_again.visible = false;
            this._img_stone_clear.visible = false;
            this._txt_stone_clear.visible = false;
            this._btn_clear.visible = false;

            this._txt_buy.visible = false;
            this._img_stone_buy.visible = false;
            this._txt_stone_cost.visible = false;
            this._txt_times_buy.visible = false;
            this._btn_buy.visible = false;

            this.isCooling = false;
            if(data.data.fightCount < 5) {
                var allTime = (Cache.getServerTime() - this._myDataInfo.lastFightTime * 1000) / 1000;
                if(data.data.lastFightTime > 0 && allTime < PkView.TIME_COLD) {
                    this.isCooling = true;
                    this.schedule(this.timeRunning, 1.0);
                }
            } else {
                this._txt_times[0].setString(0);
                this._txt_time_cold.visible = false;
                this._txt_pk_again.visible = false;
                this._img_stone_clear.visible = false;
                this._txt_stone_clear.visible = false;
                this._btn_clear.visible = false;

                this.updateBuyTimes();
            }

        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaInfo, []);
    },

    onExplain : function() {
        var explain = new Cross3v3Explain();
        this._targe.addChild(explain, 20);
    },

    onPkRank : function() {
        EventDispatcher.shared().addListener(SVRCMD.Cross3v3ArenaRank, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.Cross3v3ArenaRank);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            var rank = new Cross3v3RankView(data.data.ranks, this._myDataInfo, this._rankList);
            this._targe.addChild(rank, 20);
        }, this);

        Loading.add();
        var level = gamePlayer.crossRankLv || NumUnit.getLevelPart(gamePlayer.team_lv)
        Netty.shared().sendPackage(SVRCMD.Cross3v3ArenaRank, [level]);
    },

    onFightNotes : function() {
        var note = new Cross3v3FightNotes();
        this._targe.addChild(note, 20);
    },

    

    

    toChallenge : function() {
        if(this._fightCount >= 5) {
            NumUnit.prompts(LANSTR.PkFoeItemRender_cishuyongwan);
            return ;
        }

        if(this.isCooling) {
            NumUnit.prompts(LANSTR.PkFoeItemRender_lengque);
            return ;
        }

        cc.log("挑战");
        EventDispatcher.shared().addListener(SVRCMD.CrossMatch3v3ArenaFighters, function (cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.CrossMatch3v3ArenaFighters);
            Loading.remove();
            var errorcode = pkgReader.getPkgError(data);
            if(errorcode) {
                return;
            }

            var challenge = new Cross3v3ChallengeView(data.data, this._myDataInfo);
            this._targe.addChild(challenge, 20);
        }, this);

        Loading.add();
        Netty.shared().sendPackage(SVRCMD.CrossMatch3v3ArenaFighters, []);
    },

    toAdjust : function() {
        cc.log("调整");
        var layer = new Cross3v3SetView(this._def_id_arr);
        this._targe.addChild(layer, 20);
    },

    onExit : function() {
        if(this._defend_bg)
            cc.eventManager.removeListeners(this._defend_bg);
        EventDispatcher.shared().removeListenerByDelgate(this);
        this._def_id_arr = [];
        this._super();
    }
});

(function() {
    CrossBattleChoose.prototype.choose3v3 = function() {
        if (gamePlayer.team_lv < 70) { NumUnit.prompts("XS 3v3 mở từ cấp 70"); return; }
        if (gamePlayer.getHeros.filter(function(hero) { return hero.has_awake; }).length < 3) {
            NumUnit.prompts("Cần ít nhất 3 ninja đã thức tỉnh"); return;
        }
        Netty.withCrossAccess("dark_arena", this, function() {
            this._target.addChild(new Cross3v3MainView(this._target), tagMain.NINJA_MAIN_LAYER, this._target.popupTag);
            this.onClose();
        });
    };
})();

(function () {
    function button(layer, x, y, label, callback, fontSize) {
        var btn = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, callback, layer);
        btn.setPosition(x, y);
        layer.addChild(btn);
        NumUnit.initLabelYellow(btn.width / 2, btn.height / 2, btn, fontSize || 21, label);
        return btn;
    }

    function heroIcon(parent, x, y, id, quality, size, dimmed) {
        size = size || 36;
        var icon = Hero.getIconByHeroIdNQuality(id, quality || 1);
        if (!icon) return;
        var face = NumUnit.initImage(x, y, "#head_" + icon + ".jpg", parent);
        face.setScale(size / face.width);
        face.setAnchorPoint(cc.p(.5, .5));
        face.setPosition(x, y);
        if (dimmed) face.setColor(cc.color(113, 107, 125));
        if (quality) {
            var frame = NumUnit.initImage(x, y, "#head_quality_" + quality + ".png", parent);
            frame.setScale((size + 2) / frame.width);
        frame.setAnchorPoint(cc.p(.5, .5));
        frame.setPosition(x, y);
            if (dimmed) frame.setOpacity(165);
        }
    }

    var roundNames = ["Vòng ngoài", "Top 16", "Tứ kết", "Bán kết", "Chung kết"];

    function roundName(round) {
        return round === 0 ? "Vòng loại" : roundNames[round - 1];
    }

    function feederName(id) {
        if (/^VL\d+$/.test(id || "")) return "vòng loại " + id.slice(2);
        var stages = /^(L|R)(16-|Q|S)([1-4]?)$/.exec(id || "");
        if (!stages) return /^M\d+$/.test(id || "") ? "trận " + id.slice(1) : "";
        var title = {"16-":"Top 16", Q:"tứ kết", S:"bán kết"}[stages[2]];
        return title + (stages[3] ? " " + stages[3] : "") + (stages[1] === "L" ? " nhánh trái" : " nhánh phải");
    }

    function tournamentSeconds(deadline, now) {
        return Math.max(0, Math.ceil((deadline - now) / 1000));
    }

    function tournamentClock(seconds) {
        var minutes = Math.floor(seconds / 60);
        var rest = seconds % 60;
        return (minutes < 10 ? "0" : "") + minutes + ":" + (rest < 10 ? "0" : "") + rest;
    }

    var luanVoBattleBackground = "res/luan_vo/battle-arena-shinobiworld.jpg";

    var nextLineupRequest = 0;

    function recordedQuality(game, side, index) {
        var draft = game.draft || game.recoveredLineup;
        var quality = draft.qualities && draft.qualities[side] && draft.qualities[side][index];
        var recovered = game.recoveredLineup;
        if (!quality && recovered) {
            var position = recovered.picks[side].indexOf(draft.picks[side][index]);
            if (position >= 0) quality = recovered.qualities[side][position];
        }
        return quality > 0 ? quality : null;
    }

    function bracketPlate(node, x, y, width, height, cut, fill, edge) {
        var left = x - width / 2, right = x + width / 2;
        var top = y + height / 2, bottom = y - height / 2;
        node.drawPoly([cc.p(left+cut, bottom), cc.p(right-cut, bottom), cc.p(right, bottom+cut),
            cc.p(right, top-cut), cc.p(right-cut, top), cc.p(left+cut, top),
            cc.p(left, top-cut), cc.p(left, bottom+cut)], fill, .65, edge);
    }

    function bracketDiamond(node, x, y, size, fill, edge) {
        node.drawPoly([cc.p(x-size,y), cc.p(x,y-size), cc.p(x+size,y), cc.p(x,y+size)], fill, .5, edge);
    }

    var tournamentTeamColors = [
        {base:[21,33,54], ridge:[48,80,117], metal:[105,160,204], ink:[184,220,248]},
        {base:[49,28,44], ridge:[100,50,63], metal:[190,112,116], ink:[250,189,182]}
    ];

    function tournamentColor(values, alpha) {
        return cc.color(values[0], values[1], values[2], alpha === undefined ? 255 : alpha);
    }

    var detailCornerArt = "res/luan_vo/draft-ornate-corner.png";

    function drawDetailFrame(layer,x,y,width,height) {
        var frame = new cc.DrawNode();
        var clear = cc.color(0,0,0,0);
        bracketPlate(frame,x,y-1,width+4,height+4,14,cc.color(11,9,22,155),clear);
        bracketPlate(frame,x,y,width,height,14,cc.color(29,18,35,196),cc.color(165,137,145,220));
        bracketPlate(frame,x,y,width-9,height-9,10,clear,cc.color(124,98,126,145));
        layer.addChild(frame);
        [-1,1].forEach(function (side) {
            [-1,1].forEach(function (vertical) {
                var corner = NumUnit.initImage(x+side*(width/2-5.5),y+vertical*(height/2-4),detailCornerArt,layer);
                corner.setAnchorPoint(cc.p(.5,.5));
                var scale = 42/corner.height;
                corner.setScaleX(-side*scale);
                corner.setScaleY(vertical*scale);
            });
        });
    }

    function drawDetailScore(layer, cx, y, names, score) {
        var frame = new cc.DrawNode(), width = Math.min(293,WINSIZE.width*.29);
        var clear = cc.color(0,0,0,0), gold = cc.color(233,179,113);
        tournamentTeamColors.forEach(function (palette, side) {
            var direction = side ? 1 : -1;
            var x = cx + direction*(width/2+54);
            var metal = tournamentColor(palette.metal);
            bracketPlate(frame,x,y-1,width+3,35,11,cc.color(12,10,24,210),clear);
            bracketPlate(frame,x,y,width,34,10,tournamentColor(palette.base),metal);
            bracketPlate(frame,x,y,width-6,28,8,clear,tournamentColor(palette.ridge));
            var lineX = x + direction * (width/2-14);
            bracketDiamond(frame,lineX,y,3.3,tournamentColor(palette.ridge),metal);
        });
        bracketPlate(frame,cx,y,92,41,10,cc.color(61,34,44),gold);
        bracketPlate(frame,cx,y,83,33,7,clear,cc.color(150,95,75));
        layer.addChild(frame);
        tournamentTeamColors.forEach(function (palette, side) {
            var x = cx + (side ? 1 : -1) * (width/2+54);
            var name = names[side];
            var caption = NumUnit.initLabel(x,y,layer,16,name,tournamentColor(palette.ink));
            var available = width-42;
            while (caption.width > available && name.length > 4) {
                name = name.slice(0,-1);
                caption.setString(name+'…');
            }
        });
        NumUnit.initLabelYellow(cx,y,layer,29,score.join('–'));
    }

    function drawTeamFrame(board,x,top,width,height,palette) {
        var y = top-height/2;
        var clear = cc.color(0,0,0,0), metal = tournamentColor(palette.metal);
        var ridge = tournamentColor(palette.ridge), shine = tournamentColor(palette.ink,195);
        bracketPlate(board,x,y-2,width+4,height+3,14,cc.color(10,10,21,166),clear);
        bracketPlate(board,x,y,width,height,13,tournamentColor(palette.base,248),metal);
        bracketPlate(board,x,y,width-9,height-9,9,clear,ridge);
        [-1,1].forEach(function (side) {
            var edge = x+side*width/2, bottom = top-height;
            function at(dx,dy) { return cc.p(edge-side*dx,top-dy); }
            board.drawPoly([at(0,38),at(0,13),at(6,17),at(6,32)],ridge,.55,metal);
            board.drawPoly([at(0,13),at(13,0),at(17,6),at(6,17)],ridge,.55,metal);
            board.drawPoly([at(13,0),at(72,0),at(62,6),at(17,6)],ridge,.55,metal);
            board.drawSegment(at(14,2),at(61,2),.65,shine);
            board.drawSegment(at(2,31),at(2,14),.65,shine);
            board.drawSegment(cc.p(edge-side*6,bottom+30),cc.p(edge-side*6,bottom+14),.74,metal);
            board.drawSegment(cc.p(edge-side*6,bottom+14),cc.p(edge-side*14,bottom+6),.74,metal);
            board.drawSegment(cc.p(edge-side*14,bottom+6),cc.p(edge-side*43,bottom+6),.74,metal);
        });
    }

    function drawDetailTeam(layer,x,top,width,height,palette) {
        var board = new cc.DrawNode();
        drawTeamFrame(board,x,top,width,height,palette);
        var ridge = tournamentColor(palette.ridge), metal = tournamentColor(palette.metal);
        var crestY = top - height*.10, crestWidth = Math.min(164,width*.40);
        bracketPlate(board,x,crestY,crestWidth,25,8,ridge,metal);
        var dividerY = top-height*.65;
        [-1,1].forEach(function (side) {
            var near = x+side*(crestWidth/2+10), far = x+side*(width/2-24);
            board.drawSegment(cc.p(near,crestY),cc.p(far,crestY),.65,ridge);
            bracketDiamond(board,near,crestY,2.5,ridge,metal);
            board.drawSegment(cc.p(x+side*53,dividerY),cc.p(far,dividerY),.56,ridge);
        });
        layer.addChild(board);
    }

    var bracketRunes = [
        [[[-3,-2],[1,-4],[0,0],[3,3]],[[-3,3],[2,-1]]],
        [[[-3,-3],[2,-2],[-2,1],[4,3]],[[2,-4],[1,3]]],
        [[[-3,-3],[-1,0],[3,-2],[1,3]],[[-4,2],[-1,0]]]
    ];

    function bracketTint(left, opacity) {
        return left ? cc.color(212, 176, 255, opacity) : cc.color(255, 190, 137, opacity);
    }

    function drawBracketStroke(layer, points, ink, backing, dashWidth, backingWidth) {
        // Carry the dash spacing through the bends so each connector reads as one stroke.
        for (var p = 1; p < points.length; p++) {
            var previous = points[p-1], point = points[p];
            if (previous.x !== point.x || previous.y !== point.y) layer.drawSegment(previous, point, backingWidth, backing);
        }
        var offset = 0, dash = 2.8, interval = 5;
        for (var k = 1; k < points.length; k++) {
            var a = points[k-1], b = points[k], dx = b.x-a.x, dy = b.y-a.y;
            var length = Math.sqrt(dx*dx + dy*dy);
            if (length < .001) continue;
            for (var mark = -offset; mark < length; mark += interval) {
                var start = Math.max(0, mark), finish = Math.min(length, mark + dash);
                if (finish > start) layer.drawSegment(
                    cc.p(a.x+dx*start/length, a.y+dy*start/length),
                    cc.p(a.x+dx*finish/length, a.y+dy*finish/length), dashWidth, ink);
            }
            offset = (offset + length) % interval;
        }
    }

    function drawBracketRunes(layer, mid, fromY, vertical, height, runeInk) {
        for (var d = 9; d < height-7; d += 12) {
            var y = fromY + vertical*d;
            bracketRunes[Math.floor(d/12) % bracketRunes.length].forEach(function (stroke) {
                for (var p = 1; p < stroke.length; p++) {
                    var start = stroke[p-1], end = stroke[p];
                    layer.drawSegment(cc.p(mid-start[1], y-start[0]), cc.p(mid-end[1], y-end[0]), .53, runeInk);
                }
            });
        }
    }

    function drawFinalBorder(layer, x, y, width, height, cut) {
        var top = y + height / 2, bottom = y - height / 2;
        [-1, 1].forEach(function (side) {
            var rail = x + side * width / 2, corner = rail - side * cut;
            var points = [cc.p(x,top), cc.p(corner,top), cc.p(rail,top-cut),
                cc.p(rail,bottom+cut), cc.p(corner,bottom), cc.p(x,bottom)];
            var left = side === -1;
            drawBracketStroke(layer, points, bracketTint(left, 255), bracketTint(left, 91), .78, 1.35);
            drawBracketRunes(layer, rail, top - cut, -1, height - cut * 2, bracketTint(left, 240));
        });
    }

    function drawBracketWire(layer, from, fromY, to, toY, resolved) {
        var horizontal = from <= to ? 1 : -1;
        var mid = (from + to) / 2;
        var vertical = toY >= fromY ? 1 : -1;
        var height = Math.abs(toY - fromY);
        var radius = Math.min(5, height / 2, Math.abs(mid - from) / 2);
        var ink = bracketTint(horizontal > 0, resolved ? 239 : 125);
        var backing = cc.color(44, 26, 50, resolved ? 194 : 132);
        var points = [cc.p(from, fromY)];
        if (radius) {
            points.push(cc.p(mid - horizontal * radius, fromY));
            for (var i = 1; i <= 4; i++) {
                var t = i / 4;
                points.push(cc.p(mid - horizontal * radius * (1-t) * (1-t), fromY + vertical * radius * t * t));
            }
            points.push(cc.p(mid, toY - vertical * radius));
            for (var j = 1; j <= 4; j++) {
                var u = j / 4;
                points.push(cc.p(mid + horizontal * radius * u * u, toY - vertical * radius * (1-u) * (1-u)));
            }
        }
        points.push(cc.p(to, toY));

        drawBracketStroke(layer, points, ink, backing, .46, 1.3);
        drawBracketRunes(layer, mid, fromY, vertical, height, bracketTint(horizontal > 0, resolved ? 224 : 113));
        return {x:mid, y:toY, color:ink};
    }

    var activeDraftColors = [
        {base:[27,52,82], ridge:[65,111,153], metal:[131,205,250], ink:[218,243,255]},
        {base:[73,36,51], ridge:[140,72,87], metal:[247,145,137], ink:[255,217,208]}
    ];

    function drawInsetPlate(layer,x,y,width,height,cut,fill,edge,shadow) {
        var node = new cc.DrawNode();
        bracketPlate(node,x,y,width,height,cut,fill,edge);
        bracketPlate(node,x,y,width-5,height-5,Math.max(2,cut-2),cc.color(0,0,0,0),shadow);
        layer.addChild(node);
    }

    var draftSelectionSeal = "res/luan_vo/draft-selection-seal.png";
    var draftOrnateFrame = "res/luan_vo/draft-ornate-frame.png";

    function drawOrnateDraftFrame(layer,x,y,width,height) {
        var surface = new cc.DrawNode();
        bracketPlate(surface,x,y,width-64,height-44,13,cc.color(27,18,36,197),cc.color(0,0,0,0));
        layer.addChild(surface);
        var frame = NumUnit.initImage(x,y,draftOrnateFrame,layer);
        frame.setScaleX(width / frame.width);
        frame.setScaleY(height / frame.height);
    }

    function drawDraftLineupSlot(layer,x,y,size,id,quality) {
        if (id) {
            heroIcon(layer,x,y,id,quality,size);
        } else {
            var slot = NumUnit.initImage(x,y,"#head_quality_1.png",layer);
            slot.setAnchorPoint(cc.p(.5,.5));
            slot.setPosition(x,y);
            slot.setScale((size+2)/slot.width);
            slot.setColor(cc.color(156,163,185));
            slot.setOpacity(119);
        }
    }

    function draftScrollPercent(scroll, overflow) {
        if (overflow <= 0) return 0;
        return Math.max(0, Math.min(100, 100 * (1 + scroll.getInnerContainer().getPositionY() / overflow)));
    }

    function drawDraftScrollBar(layer, scroll, x, bottom, height, overflow) {
        var rail = new cc.DrawNode();
        var top = bottom + height;
        var start = bottom + 18, end = top - 18;
        var thumbHeight = Math.max(24, (end - start) * height / (height + overflow));
        var thumbTop = end - thumbHeight / 2;
        var travel = end - start - thumbHeight;
        if (travel <= 0) return;

        var gold = cc.color(250, 210, 147);
        var trim = cc.color(154, 120, 107);
        var shadow = cc.color(22, 19, 31);
        rail.drawSegment(cc.p(x,start), cc.p(x,end), 4.5, trim);
        rail.drawSegment(cc.p(x,start), cc.p(x,end), 3.6, shadow);
        [1, -1].forEach(function (direction) {
            var arrowY = direction > 0 ? top - 6 : bottom + 6;
            rail.drawSegment(cc.p(x-3.6,arrowY - direction * 2), cc.p(x,arrowY + direction * 2), .9, gold);
            rail.drawSegment(cc.p(x,arrowY + direction * 2), cc.p(x+3.6,arrowY - direction * 2), .9, gold);
        });
        layer.addChild(rail, 2);

        var thumb = new cc.DrawNode();
        var stem = thumbHeight / 2 - 4;
        thumb.drawSegment(cc.p(0,-stem), cc.p(0,stem), 4.5, cc.color(102, 54, 44));
        thumb.drawSegment(cc.p(0,-stem), cc.p(0,stem), 3.4, gold);
        thumb.drawSegment(cc.p(0,-3), cc.p(0,3), .9, cc.color(131, 76, 54));
        thumb.setPosition(x, thumbTop);
        rail.addChild(thumb);
        function syncThumb() {
            var y = thumbTop - travel * draftScrollPercent(scroll, overflow) / 100;
            if (Math.abs(thumb.getPositionY() - y) > .15) thumb.setPositionY(y);
        }
        syncThumb();
        rail.schedule(syncThumb, 1 / 30);

        var grabOffset = 0;
        function scrollTo(y) {
            var percent = 100 * (thumbTop - (y - grabOffset)) / travel;
            scroll.jumpToPercentVertical(Math.max(0, Math.min(100, percent)));
            syncThumb();
        }
        cc.eventManager.addListener(cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE,
            swallowTouches: true,
            onTouchBegan: function (touch) {
                var point = rail.convertToNodeSpace(touch.getLocation());
                if (Math.abs(point.x - x) > 12 || point.y < bottom - 3 || point.y > top + 3) return false;
                var delta = point.y - thumb.getPositionY();
                grabOffset = Math.abs(delta) <= thumbHeight / 2 ? delta : 0;
                scrollTo(point.y);
                return true;
            },
            onTouchMoved: function (touch) { scrollTo(rail.convertToNodeSpace(touch.getLocation()).y); }
        }), rail);
    }

    function drawDraftSelection(scroll, x, y, size) {
        var mark = new cc.DrawNode();
        var edge = size / 2 + 3.5;
        var left = cc.p(x - edge, y - edge), right = cc.p(x + edge, y + edge);
        var clear = cc.color(0, 0, 0, 0);
        mark.drawRect(left, right, clear, 3.2, cc.color(22, 13, 29, 235));
        mark.drawRect(left, right, clear, 2.2, cc.color(244, 171, 65));
        mark.drawRect(left, right, clear, 1.05, cc.color(255, 238, 182));
        var bright = cc.color(255, 248, 213);
        var length = Math.min(15, size / 4);
        [-1, 1].forEach(function (horizontal) {
            [-1, 1].forEach(function (vertical) {
                var corner = cc.p(x + horizontal * edge, y + vertical * edge);
                mark.drawSegment(corner, cc.p(corner.x - horizontal * length, corner.y), 1.55, bright);
                mark.drawSegment(corner, cc.p(corner.x, corner.y - vertical * length), 1.55, bright);
            });
        });
        scroll.addChild(mark, 4);
        var sealSize = Math.min(30, size * .45);
        var seal = NumUnit.initImage(x + edge - sealSize / 3, y + edge - sealSize / 3, draftSelectionSeal, scroll);
        seal.setScale(sealSize / seal.width);
        seal.setLocalZOrder(5);
    }

    var LuanVoBracketView = BaseLayer.extend({
        addRes: function () { this._super(res_cross_choose.concat(["res/luan_vo/shinobi-duel.png","res/luan_vo/shinobiworld-logo.png","res/luan_vo/guild_panel.png","res/luan_vo/team_name_frame.png","res/luan_vo/tean_ban1.png","res/luan_vo/tean_ban2.png",draftSelectionSeal,draftOrnateFrame,detailCornerArt,betCoinArt])); },

        initLayer: function () {
            this._super();
            var self = this;
            var cx = WINSIZE.width / 2, cy = WINSIZE.height / 2;
            var art = NumUnit.initImage(cx, cy, "res/luan_vo/shinobi-duel.png", this);
            art.setScale(Math.max(WINSIZE.width / art.width, WINSIZE.height / art.height));
            var panel = new cc.DrawNode();
            this.addChild(panel);
            panel.drawRect(cc.p(0, 0), cc.p(WINSIZE.width, WINSIZE.height),
                cc.color(13, 12, 28, 93), 0, cc.color(0, 0, 0, 0));
            var header = NumUnit.initImage(cx, WINSIZE.height - 39, "#panel_normal_title.png", this);
            header.setScaleX(WINSIZE.width / header.width);
            header.setScaleY(78 / header.height);
            var logo = NumUnit.initImage(cx, WINSIZE.height - 39, "res/luan_vo/shinobiworld-logo.png", this);
            logo.setScale(Math.min(300 / logo.width, 78 / logo.height));
            this._boardHeading = NumUnit.initLabel(124, WINSIZE.height - 40, this, 18, "CÂY ĐẤU VÔ ĐỊCH", cc.color(255, 235, 204));
            this._boardHeading.setLocalZOrder(3);
            NumUnit.initBtnClose(WINSIZE.width - 34, WINSIZE.height - 37, this, this.onClose);
            this._zoom = 1;
            this._zoomButtons = [-.25, .25].map(function (amount, index) {
                var x = WINSIZE.width - 187 + index * 64, y = WINSIZE.height - 37;
                var btn = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, function () {
                    self.changeZoom(amount);
                }, self);
                btn.setPosition(x, y);
                btn.setScale(.47);
                self.addChild(btn, 3);
                var mark = new cc.DrawNode();
                mark.drawSegment(cc.p(x - 7, y), cc.p(x + 7, y), 1.7, cc.color(63, 31, 22));
                if (index) mark.drawSegment(cc.p(x, y - 7), cc.p(x, y + 7), 1.7, cc.color(63, 31, 22));
                self.addChild(mark, 4);
                return {button:btn,mark:mark};
            });
            this._back = new cc.Node();
            this.addChild(this._back, 4);
            var backX = 90, backY = WINSIZE.height - 38;
            var backButton = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, function () {
                self.returnToBracket();
            }, this);
            backButton.setPosition(backX, backY);
            backButton.setScale(.87);
            backButton.setOpacity(0);
            this._back.addChild(backButton);
            this.drawPanel(this._back, backX, backY, 112, 32, cc.color(45, 26, 42, 245), cc.color(216, 157, 103));
            var arrow = new cc.DrawNode();
            var arrowInk = cc.color(255, 214, 155);
            arrow.drawSegment(cc.p(backX - 39, backY), cc.p(backX - 27, backY), 1.15, arrowInk);
            arrow.drawSegment(cc.p(backX - 39, backY), cc.p(backX - 34, backY + 5), 1.15, arrowInk);
            arrow.drawSegment(cc.p(backX - 39, backY), cc.p(backX - 34, backY - 5), 1.15, arrowInk);
            this._back.addChild(arrow);
            NumUnit.initLabel(backX + 9, backY, this._back, 17, "Cây đấu", arrowInk);
            this._back.setVisible(false);
            this._bracketLayer = new cc.Node();
            var mask = new cc.DrawNode();
            mask.drawRect(cc.p(0, 62), cc.p(WINSIZE.width, WINSIZE.height - 79),
                cc.color(255, 255, 255, 255), 0, cc.color(255, 255, 255, 255));
            this._boardClip = new cc.ClippingNode(mask);
            this._boardClip.addChild(this._bracketLayer);
            this.addChild(this._boardClip, 1);
            this._liveHeader = new cc.Node();
            this.addChild(this._liveHeader, 4);
            header.setLocalZOrder(2);
            logo.setLocalZOrder(3);
            this._status = NumUnit.initLabel(cx, cy, this, 23, "Đang tải sơ đồ Luận võ…");
            this._status.setLocalZOrder(2);
            this._mode = "bracket";
            this._matchTargets = [];
            this.initBetLeaderboard();
            var touch = cc.EventListener.create({
                event: cc.EventListener.TOUCH_ONE_BY_ONE,
                swallowTouches: false,
                onTouchBegan: function (touch) {
                    if (self._rankPopup) return false;
                    var point = touch.getLocation();
                    if (self._mode === "room" && self._room && (self._room.phase === "draft" || self._room.phase === "packing")) {
                        var local = self._bracketLayer.convertToNodeSpace(point);
                        self._pressedHero = (self._heroTargets || []).filter(function (tile) {
                            return Math.abs(tile.x - local.x) < (tile.width || tile.size) / 2 && Math.abs(tile.y - local.y) < tile.size / 2;
                        })[0];
                        if (self._pressedHero) { self._dragOrigin = point; self._dragged = false; return true; }
                    }
                    if (self._mode !== "bracket" || point.y < 62 || point.y > WINSIZE.height - 86) return false;
                    self._dragOrigin = point;
                    self._dragged = false;
                    return true;
                },
                onTouchMoved: function (touch) {
                    var delta = touch.getDelta();
                    var point = touch.getLocation();
                    if (Math.abs(point.x - self._dragOrigin.x) + Math.abs(point.y - self._dragOrigin.y) > 9) self._dragged = true;
                    if (!self._dragged || self._mode !== "bracket") return;
                    var layer = self._bracketLayer;
                    self.positionBracket(layer.getPositionX() + delta.x, layer.getPositionY() + delta.y);
                },
                onTouchEnded: function (touch) {
                    var pressed = self._pressedHero;
                    self._pressedHero = null;
                    if (pressed && pressed.prepId !== undefined && !self._dragged && self.canEditPreparation()) {
                        self._prepHero = pressed.prepId;
                        self.renderRoom();
                        return;
                    }
                    if (pressed && pressed.filter !== undefined && !self._dragged && self._mode === "room" &&
                        self._room.phase === "draft") {
                        self._filter = pressed.filter;
                        self._draftScroll = null;
                        self.renderRoom();
                        return;
                    }
                    if (pressed && !self._dragged && self._mode === "room" && self._room.draft &&
                        self._room.draft.step === pressed.step && self._room.draft.available.indexOf(pressed.id) >= 0) {
                        var current = self._selectedHeroes.indexOf(pressed.id);
                        if (current >= 0) self._selectedHeroes.splice(current, 1);
                        else if (self._selectedHeroes.length < self._room.draft.turn[2]) self._selectedHeroes.push(pressed.id);
                        self.renderRoom();
                        return;
                    }
                    if (self._dragged || self._mode !== "bracket") return;
                    var location = touch.getLocation();
                    if (location.y < 62 || location.y > WINSIZE.height - 79) return;
                    var point = self._bracketLayer.convertToNodeSpace(location);
                    var found = self._matchTargets.filter(function (card) {
                        return Math.abs(card.x - point.x) <= card.width / 2 && Math.abs(card.y - point.y) <= card.height / 2;
                    })[0];
                    if (found) self.openMatch(found.match);
                }
            });
            cc.eventManager.addListener(touch, this);
            EventDispatcher.shared().addListener("TournamentRoom", function (cmd, packet) {
                var action = self._pendingRoom;
                self._pendingRoom = null;
                if (self._mode === "bracket") return;
                if (pkgReader.getPkgError(packet)) {
                    if (action === "choose") self._selectedHeroes = [];
                    return;
                }
                var incoming = packet.data.room;
                if (!self._activeMatch || incoming.match.id !== self._activeMatch.id) return;
                var previous = self._room;
                self._room = incoming;
                if (incoming.phase !== "draft") self._draftNoticeTurn = null;
                if (packet.data.inventory) self._inventory = packet.data.inventory;
                if (!previous || action === "choose" || previous.draft && self._room.draft &&
                    previous.draft.step !== self._room.draft.step) self._selectedHeroes = [];
                self._mode = "room";
                var game = incoming.games[incoming.games.length - 1];
                if (previous && game && incoming.games.length > previous.games.length &&
                    !game.walkover && (incoming.side >= 0 || incoming.observer)) {
                    self._heldReplay = game.game;
                    self.closeExpiredPreparationEditor();
                    self.showArenaLoading(false);
                    self.replay(game.game);
                    return;
                }
                if (self._heldReplay) return;
                if(action==="state" && previous && previous.phase==="firstPick" && incoming.phase==="firstPick" && previous.deadline===incoming.deadline && previous.observer===incoming.observer && self._firstClock){
                    self._firstClock.setString(Math.max(0,Math.ceil((incoming.deadline-incoming.serverTime)/1000))+" s");
                }else if (action === "state" && previous && previous.phase === "draft" && incoming.phase === "draft" &&
                    previous.draft.step === incoming.draft.step && previous.draft.deadline === incoming.draft.deadline &&
                    previous.draft.firstPickSide === incoming.draft.firstPickSide &&
                    self._draftTimerLabel) {
                    self.updateDraftClock(incoming);
                } else if (action === "state" && previous && previous.phase === "packing" && incoming.phase === "packing" &&
                    previous.deadline === incoming.deadline && String(previous.locked) === String(incoming.locked) &&
                    self._prepTimerLabel) {
                    self.updatePrepClock(incoming);
                } else if (action === "state" && previous && previous.phase === incoming.phase &&
                    (incoming.phase === "waiting" || incoming.phase === "between") &&
                    (!self._faceoffStarting || self._faceoffStarting > incoming.serverTime) &&
                    previous.deadline === incoming.deadline && previous.deadlineKind === incoming.deadlineKind &&
                    previous.match.scheduledAt === incoming.match.scheduledAt && previous.match.roundOpened === incoming.match.roundOpened &&
                    String(previous.ready) === String(incoming.ready) && previous.note === incoming.note &&
                    JSON.stringify(previous.profiles) === JSON.stringify(incoming.profiles)) {
                    self.updateFaceoffClock(incoming);
                } else self.renderRoom();
                self.closeExpiredPreparationEditor();
                if (!self._pendingReplay && self._room.phase === "between" && self._room.side >= 0 && !self._room.ready[self._room.side] && action !== "ready")
                    self.requestRoom("ready");
            }, this);
            EventDispatcher.shared().addListener("TournamentReplay", function (cmd, packet) {
                var request = self._pendingReplay;
                self._pendingReplay = null;
                if (request && self._activeMatch && request.matchId === self._activeMatch.id &&
                    self._mode !== "bracket") {
                    if (pkgReader.getPkgError(packet) || !packet.data || !packet.data.history) self.arenaReplayFailed();
                    else self.playReplay(packet.data.history);
                }
            }, this);
            EventDispatcher.shared().addListener("TournamentBet", function (cmd, packet) {
                var data = packet.data, match = self._activeMatch;
                if (data && data.action === "leaderboard") {
                    if (self._updateBetLeaderboard) self._updateBetLeaderboard(data);
                    return;
                }
                if (self._mode !== "detail" || !data || !match || data.matchId !== match.id) return;
                var wagerSent = data.action === "place" || data.action === "add";
                if (wagerSent) self._placingBet = false;
                if (data.error) {
                    if (wagerSent) {
                        if (self._updateBetPopup) self._updateBetPopup(self._market,data.error);
                        self.requestMarket("state");
                    }
                    return;
                }
                if (!data.market) return;
                var changed = JSON.stringify(self._market) !== JSON.stringify(data.market);
                self._market = data.market;
                if (data.market.item) gamePlayer.updateItem(data.market.item);
                if (wagerSent && data.market.own) {
                    if (self._betPopup) self._betPopup.removeFromParent(true);
                    self._betPopup = null;
                    self._updateBetPopup = null;
                    NumUnit.prompts(data.action === "add" ? "Đã đặt thêm. Tổng phiếu " +
                        self.betNumber(data.market.own.amount) + " xu." : "Đã lưu phiếu dự đoán.");
                } else if (self._updateBetPopup) self._updateBetPopup(data.market);
                if (changed) self.renderDetail();
            }, this);
            this.schedule(function () { self.requestMarket("state"); },2);
            EventDispatcher.shared().addListener("TournamentLineup", function (cmd, packet) {
                var lineup = packet.data;
                var match = self._activeMatch;
                if (!lineup || !match || lineup.matchId !== match.id) return;
                var game;
                if (self._mode === "detail")
                    game = match.games.filter(function (item) { return item.game === lineup.game; })[0];
                else if (self._mode === "room" && self._room.observer && self._refereeHistory)
                    game = self._refereeHistory[lineup.game];
                if (!game || game.lineupRequest !== lineup.request) return;
                game.lineupRequest = null;
                self.showPastLineup(game, lineup);
            }, this);
            this.schedule(function () {
                if (self._mode === "room" && self._room.phase !== "done" && !self._pendingReplay && !self._loadingArenaReplay) self.requestRoom("state");
            }, 1);
            this.schedule(function () {
                var match = self._activeMatch;
                if (self._mode === "bracket" || self._mode === "detail" && match &&
                    (match.betsEnabled || !match.canEnter && match.waitingForReferee && match.winner < 0) && !self._pendingReplay)
                    Netty.shared().sendPackage("TournamentBracket", ["vl"]);
            }, 4);
            EventDispatcher.shared().addListener("TournamentBracket", function (cmd, packet) {
                if (pkgReader.getPkgError(packet)) {
                    self._status.setString("Không tải được sơ đồ Luận võ.");
                    return;
                }
                var tournament = packet.data && packet.data.tournament;
                self.updateLiveHeader(tournament && tournament.streamUrl);
                self._betRankingEnabled = !!(packet.data && packet.data.betsEnabled);
                self._betRankButton.setVisible(self._mode === "bracket" && self._betRankingEnabled);
                if (self._mode === "bracket") {
                    var snapshot = JSON.stringify(tournament && tournament.matches.map(function (match) {
                        return [match.slots, match.score, match.winner, match.phase, match.games.length,
                            match.canEnter, match.waitingForReferee, match.scheduledAt, match.streamUrl, match.note, match.betsOpen];
                    }));
                    if (snapshot !== self._boardSnapshot) {
                        self._boardSnapshot = snapshot;
                        self.renderBracket(tournament);
                    } else if (tournament) self._status.setString("");
                }
                else if (self._mode === "detail" && self._activeMatch && (self._activeMatch.betsEnabled || self._activeMatch.waitingForReferee) && tournament) {
                    var active = self._activeMatch;
                    var next = tournament.matches.filter(function (match) { return match.id === active.id; })[0];
                    if (next && (next.canEnter !== active.canEnter || next.winner !== active.winner || next.phase !== active.phase ||
                        next.games.length !== active.games.length || next.betsOpen !== active.betsOpen)) {
                        self._activeMatch = next;
                        self.renderDetail();
                    }
                }
            }, this);
            Netty.shared().sendPackage("TournamentBracket", ["vl"]);
        },

        returnToBracket: function () {
            this._mode = "bracket";
            this._activeMatch = null;
            this._heldReplay = null;
            this._pendingReplay = null;
            this._pendingRoom = null;
            this._room = null;
            this._boardSnapshot = null;
            this._zoom = 1;
            this._bracketLayer.removeAllChildren();
            this.showBracketChrome(true);
            this._status.setString("Đang tải sơ đồ Luận võ…");
            Netty.shared().sendPackage("TournamentBracket", ["vl"]);
        },

        positionBracket: function (x, y) {
            var z = this._zoom, w = WINSIZE.width, h = WINSIZE.height;
            this._bracketLayer.setPosition(Math.max(w * (1 - z), Math.min(0, x)),
                Math.max((h - 79) * (1 - z), Math.min(62 * (1 - z), y)));
        },

        changeZoom: function (amount) {
            if (this._mode !== "bracket") return;
            var old = this._zoom, layer = this._bracketLayer;
            this._zoom = Math.max(1, Math.min(2, old + amount));
            var ratio = this._zoom / old, x = WINSIZE.width / 2, y = WINSIZE.height / 2;
            layer.setScale(this._zoom);
            this.positionBracket(x - (x - layer.getPositionX()) * ratio, y - (y - layer.getPositionY()) * ratio);
        },

        showBracketChrome: function (visible) {
            if (!visible) {
                this._bracketLayer.setScale(1);
                this._bracketLayer.setPosition(0, 0);
            }
            this._zoomButtons.forEach(function (zoom) {
                zoom.button.setVisible(visible);
                zoom.mark.setVisible(visible);
            });
            this._boardHeading.setVisible(visible);
            this._betRankButton.setVisible(visible && !!this._betRankingEnabled);
            this._back.setVisible(!visible);
        },

        drawPanel: function (parent, x, y, w, h, fill, border) {
            var node = new cc.DrawNode();
            var points = [], r = Math.min(8, h / 4, w / 4);
            [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(function (corner, index) {
                for (var i = 0; i <= 4; i++) {
                    var angle = (index + i / 4) * Math.PI / 2;
                    points.push(cc.p(x + corner[0] * (w / 2 - r) + Math.cos(angle) * r,
                        y + corner[1] * (h / 2 - r) + Math.sin(angle) * r));
                }
            });
            node.drawPoly(points, fill, .65, border);
            parent.addChild(node);
        },

        drawTournamentFrame: function (parent, x, y, w, h) {
            var trim = new cc.DrawNode();
            var lx = x - w / 2, rx = x + w / 2, by = y - h / 2, ty = y + h / 2;
            var points = [cc.p(lx+15,by), cc.p(rx-15,by), cc.p(rx,by+15), cc.p(rx,ty-15),
                cc.p(rx-15,ty), cc.p(lx+15,ty), cc.p(lx,ty-15), cc.p(lx,by+15)];
            trim.drawPoly(points, cc.color(27, 18, 35, 196), 1, cc.color(164, 107, 87, 220));
            var gold = cc.color(218, 158, 96), shade = cc.color(104, 53, 63, 210);
            [-1, 1].forEach(function (sx) {
                [-1, 1].forEach(function (sy) {
                    var px = x + sx * w / 2, py = y + sy * h / 2;
                    trim.drawSegment(cc.p(px - sx*4, py - sy*36), cc.p(px - sx*4, py - sy*17), .8, gold);
                    trim.drawSegment(cc.p(px - sx*4, py - sy*17), cc.p(px - sx*17, py - sy*4), 1, gold);
                    trim.drawSegment(cc.p(px - sx*17, py - sy*4), cc.p(px - sx*48, py - sy*4), .8, gold);
                    trim.drawSegment(cc.p(px - sx*48, py - sy*4), cc.p(px - sx*83, py - sy*4), .65, shade);
                    var dx = px - sx*18, dy = py - sy*18;
                    trim.drawPoly([cc.p(dx-5,dy),cc.p(dx,dy-5),cc.p(dx+5,dy),cc.p(dx,dy+5)], shade, .7, gold);
                });
            });
            parent.addChild(trim);
        },

        drawSeries: function (layer, cx, y, names, score) {
            var self = this;
            var width = Math.min(300, WINSIZE.width * .3);
            [0, 1].forEach(function (side) {
                var x = cx + (side ? 1 : -1) * (width / 2 + 43);
                var ink = side ? cc.color(232, 140, 130) : cc.color(139, 190, 245);
                self.drawPanel(layer, x, y, width, 34, side ? cc.color(64, 38, 47, 255) : cc.color(32, 55, 84, 255), ink);
                var caption = names[side];
                if (caption.length > 35) caption = caption.slice(0, 32) + "…";
                NumUnit.initLabel(x, y, layer, 16, caption, ink);
            });
            this.drawPanel(layer, cx, y, 82, 40, cc.color(48, 32, 42), cc.color(222, 170, 110));
            NumUnit.initLabelYellow(cx, y, layer, 29, score.join("–"));
        },

        renderBracket: function (tournament) {
            this._bracketLayer.setScale(this._zoom);
            this.positionBracket(this._bracketLayer.getPositionX(), this._bracketLayer.getPositionY());
            this.showBracketChrome(true);
            this._matchTargets = [];
            this._bracketLayer.removeAllChildren();
            this._status.setString(tournament ? "" : "Sơ đồ Luận võ chưa được công bố.");
            if (!tournament) return;

            // Cây có vòng loại (round 0): thêm một cột ngoài cùng mỗi cánh, vẽ ngang hàng với cặp vòng ngoài mà người thắng vào.
            var hasQual = tournament.matches.some(function (match) { return match.round === 0; });
            var columnCount = hasQual ? 11 : 9, firstRound = hasQual ? 0 : 1, middleColumn = (columnCount - 1) / 2;
            var outerRow = {}, outerRows = {left:0, right:0}, feeds = {}, byes = [];
            tournament.matches.forEach(function (match) {
                if (match.round !== 1) return;
                outerRow[match.id] = outerRows[match.side]++;
                match.slots.forEach(function (slot, index) {
                    if (/^VL\d+$/.test(slot.winnerOf || "")) feeds[slot.winnerOf] = match.id;
                    if (!hasQual || !slot.qualifierBye || !slot.player) return;
                    feeds["BYE-" + match.id + "-" + index] = match.id;
                    byes.push({id:"BYE-" + match.id + "-" + index, round:0, side:match.side, bestOf:3, pseudo:true,
                        slots:[{player:slot.player}, {byeLabel:true}], score:[0, 0], winner:-1, phase:"waiting", games:[]});
                });
            });
            var top = WINSIZE.height - 107;
            var stepX = (WINSIZE.width - (hasQual ? 16 : 38)) / columnCount;
            var stepY = (top - 125) / 7 * (outerRows.left > 7 ? 6 / (outerRows.left - 1) : 1);
            // Vòng loại vẽ trước để vòng ngoài nối được dây.
            var drawList = tournament.matches.filter(function (match) { return match.round === 0; }).concat(byes,
                tournament.matches.filter(function (match) { return match.round !== 0; }));

            var positions = {};
            var columns = {};
            var layer = this._bracketLayer;
            var self = this, targets = this._matchTargets;
            var lineLayer = new cc.DrawNode();
            var seals = [];
            layer.addChild(lineLayer);
            drawList.forEach(function (match) {
                var column = match.side === "right" ? columnCount - 1 - (match.round - firstRound) : match.round - firstRound;
                var x = (hasQual ? 8 : 19) + stepX * (column + 0.5) + (match.round === 4 ? (column < middleColumn ? -4 : 4) : 0);
                var sources = match.slots.map(function (slot, index) {
                    var point = positions[slot.winnerOf] || match.round === 1 && positions["BYE-" + match.id + "-" + index];
                    return point && {x:point.x, y:point.y, width:point.width, resolved:!!slot.player, index:index};
                }).filter(Boolean);
                var row = columns[column] || 0;
                var y = match.round <= 1 ? top - 37 - (match.round ? outerRow[match.id] : outerRow[feeds[match.id]]) * stepY :
                    sources.length ? sources.reduce(function (total, point) { return total + point.y; }, 0) / sources.length :
                    top - 37 - row * stepY;
                var finalMatch = match.round === 5;
                if (row === 0) {
                    var titleY = top + 5;
                    if (finalMatch) {
                        var titlePlate = new cc.DrawNode();
                        var gold = cc.color(233, 175, 103);
                        bracketPlate(titlePlate, x, titleY, stepX * 1.06, 24, 7, cc.color(76, 32, 45, 250), gold);
                        bracketPlate(titlePlate, x, titleY, stepX * 1.06 - 5, 19, 5, cc.color(0,0,0,0), cc.color(150, 83, 69));
                        [-1, 1].forEach(function (side) {
                            bracketDiamond(titlePlate, x + side * stepX * .46, titleY, 2.2, gold, gold);
                        });
                        layer.addChild(titlePlate);
                    } else {
                        var tab = NumUnit.initImage(x, titleY, "res/luan_vo/team_name_frame.png", layer);
                        tab.setScaleX(stepX * .92 / tab.width);
                        tab.setScaleY(19 / tab.height);
                    }
                    var title = roundName(match.round);
                    var titleLabel = NumUnit.initLabelYellow(x, titleY, layer, finalMatch ? 13 : hasQual ? 11 : 12,
                        (finalMatch ? title.toUpperCase() : title) + " · BO" + match.bestOf);
                    var titleRoom = stepX * (finalMatch ? .96 : .95);
                    if (hasQual && titleLabel.width > titleRoom) titleLabel.setScaleX(titleRoom / titleLabel.width);
                }
                columns[column] = row + 1;
                var cardWidth = stepX * (finalMatch ? 1.04 : hasQual ? .9 : .88);
                var cardHeight = finalMatch ? 74 : 43;
                positions[match.id] = {x:x,y:y,width:cardWidth};
                if (!match.pseudo) targets.push({x:x, y:y, width:cardWidth, height:cardHeight, match:match});
                sources.forEach(function (source, index) {
                    var direction = source.x < x ? 1 : -1;
                    var joint = drawBracketWire(lineLayer, source.x + direction*source.width/2, source.y,
                        x - direction*cardWidth/2, match.round === 1 ? y + (source.index ? -10 : 10) : y, source.resolved);
                    if (sources.length === 2 && !finalMatch && index === 0) seals.push(joint);
                });
                var live = match.winner < 0 && ["draft", "packing", "locked", "running", "between"].indexOf(match.phase) >= 0;
                var rightWing = match.side === "right";
                var fill = finalMatch ? cc.color(55, 27, 45, 251) : rightWing ?
                    cc.color(48, 27, 39, 248) : cc.color(32, 29, 55, 248);
                var edge = finalMatch || live ? cc.color(237, 179, 105) : rightWing ?
                    cc.color(162, 103, 93) : cc.color(132, 108, 163);
                var accent = finalMatch || live ? cc.color(247, 200, 126) : rightWing ?
                    cc.color(219, 150, 119) : cc.color(184, 156, 222);
                var plate = new cc.DrawNode();
                var left = x - cardWidth / 2, right = x + cardWidth / 2;
                var clear = cc.color(0, 0, 0, 0);
                var cut = finalMatch ? 9 : 6;
                bracketPlate(plate, x, y - 1.5, cardWidth + 3, cardHeight + 2, cut + 1, cc.color(17, 12, 29, 167), clear);
                bracketPlate(plate, x, y, cardWidth, cardHeight, cut, fill, finalMatch ? clear : edge);
                var innerEdge = cc.color(edge.r, edge.g, edge.b, finalMatch ? 155 : 85);
                if (!finalMatch) {
                    bracketPlate(plate, x, y, cardWidth - 5, cardHeight - 5, cut - 2, clear, innerEdge);
                    var topY = y + cardHeight / 2;
                    var bottomY = y - cardHeight / 2;
                    [-1, 1].forEach(function (side) {
                        var rail = x + side * cardWidth / 2, corner = rail - side * cut;
                        plate.drawSegment(cc.p(corner, topY), cc.p(rail-side, topY-cut+1), .8, accent);
                        plate.drawSegment(cc.p(corner, bottomY), cc.p(rail-side, bottomY+cut-1), .65, innerEdge);
                    });
                }
                if (finalMatch) {
                    var emblemY = y + 23;
                    bracketDiamond(plate, x, emblemY, 6.5, cc.color(99, 44, 52), accent);
                    bracketDiamond(plate, x, emblemY, 2.8, accent, accent);
                    [-1, 1].forEach(function (side) {
                        var ornament = bracketTint(side === -1, 178);
                        plate.drawSegment(cc.p(x + side*11, emblemY), cc.p(x + side*34, emblemY), .55, ornament);
                        bracketDiamond(plate, x + side*38, emblemY, 1.9, ornament, ornament);
                    });
                }
                var rowY = y - (finalMatch ? 9 : 0);
                var hasScore = match.winner >= 0 || match.score[0] || match.score[1];
                var scoreDivider = right - 21;
                if (hasScore) plate.drawRect(cc.p(scoreDivider, rowY - 17), cc.p(right - 4, rowY + 17),
                    cc.color(16, 14, 27, 150), 0, clear);
                match.slots.forEach(function (slot, index) {
                    var wins = index === match.winner;
                    if (!wins) return;
                    var py = rowY + (index ? -10 : 10);
                    bracketPlate(plate, x, py, cardWidth - 8, 17, 3, cc.color(122, 74, 40, 155), clear);
                    plate.drawSegment(cc.p(left + 4, py-3.5), cc.p(left + 4, py+3.5), 1, accent);
                });
                plate.drawSegment(cc.p(left+5,rowY), cc.p(right-5,rowY), .45, innerEdge);
                if (hasScore) plate.drawSegment(cc.p(scoreDivider,rowY-17), cc.p(scoreDivider,rowY+17), .45, innerEdge);
                if (finalMatch) drawFinalBorder(plate, x, y, cardWidth, cardHeight, cut);
                layer.addChild(plate);
                match.slots.forEach(function (slot, index) {
                    var py = rowY + (index ? -10 : 10);
                    var wins = index === match.winner;
                    var ink = wins ? cc.color(255, 224, 155) : !slot.player || match.winner >= 0 ?
                        cc.color(179, 159, 177) : cc.color(250, 235, 222);
                    var name = slot.player ? (slot.luckyBye ? "★ " : "") + slot.player.name :
                        slot.byeLabel ? "Miễn đấu" :
                        (feederName(slot.winnerOf) ? "Chờ kết quả" : "Chờ tuyển thủ");
                    var font = finalMatch ? (hasQual ? 14 : 15) : hasQual ? 12 : 14;
                    var nameX = left + (slot.player ? (hasQual && !finalMatch ? 22 : 25) : 8);
                    if (slot.player) NumUnit.initLabel(left + (hasQual && !finalMatch ? 13 : 15), py, layer, hasQual ? 9 : 10, "S" + slot.player.serverId,
                        wins ? cc.color(239, 181, 111) : cc.color(179, 158, 188));
                    var caption = NumUnit.initLabel(nameX, py, layer, font, name, ink);
                    var available = (hasScore ? scoreDivider - 2 : right - 5) - nameX;
                    var minScale = hasQual ? .8 : finalMatch ? .86 : .91;
                    while (caption.width * minScale > available && name.length > 3) {
                        name = name.slice(0, -1);
                        caption.setString(name + "…");
                    }
                    if (caption.width > available) caption.setScaleX(available / caption.width);
                    caption.setAnchorPoint(cc.p(0,.5));
                    caption.setPosition(nameX,py);
                    if (hasScore) NumUnit.initLabel(right - 11.5, py, layer, font, String(match.score[index]), ink);
                });
                // Nhãn hạt giống 1 ở vòng ngoài; "Đặc quyền" khi đối thủ đến từ vòng loại hoặc được miễn vòng loại.
                if (match.round === 1 && !live) match.slots.forEach(function (slot, index) {
                    if (slot.seed !== 1) return;
                    var rival = match.slots[1 - index];
                    var favoured = /^VL\d+$/.test(rival.winnerOf || "") || !!rival.qualifierBye;
                    var tagWidth = favoured ? 76 : 36;
                    var tagX = x - (match.betsOpen && favoured ? 6 : 0), tagY = y + (index ? -1 : 1) * (cardHeight / 2 + 1);
                    var tag = new cc.DrawNode();
                    bracketPlate(tag, tagX, tagY, tagWidth, 10, 3, favoured ? cc.color(240, 178, 78) : cc.color(178, 148, 226),
                        favoured ? cc.color(255, 221, 150) : cc.color(218, 198, 250));
                    layer.addChild(tag);
                    NumUnit.initLabel(tagX, tagY, layer, 8, favoured ? "Seed 1 (Đặc quyền)" : "Seed 1", cc.color(44, 24, 40));
                });
                if (match.betsOpen) {
                    var badgeX = right - 9, badgeY = y + cardHeight/2 - 3;
                    var coin = new cc.DrawNode();
                    coin.drawDot(cc.p(badgeX,badgeY),5,cc.color(90,53,30));
                    coin.drawDot(cc.p(badgeX,badgeY),3.2,cc.color(251,188,81));
                    layer.addChild(coin);
                }
                if (live) {
                    var badgeY = y + cardHeight / 2 + (finalMatch ? 8 : 5);
                    self.drawPanel(layer, x, badgeY, 54, 13, cc.color(112, 40, 45), cc.color(230, 137, 100));
                    NumUnit.initLabel(x, badgeY, layer, 9, "ĐANG ĐẤU", cc.color(255, 222, 162));
                }
            });
            var sealLayer = new cc.DrawNode();
            layer.addChild(sealLayer);
            seals.forEach(function (seal) {
                var center = cc.p(seal.x, seal.y);
                sealLayer.drawDot(center, 6, seal.color);
                sealLayer.drawDot(center, 5.1, cc.color(50, 30, 50));
                NumUnit.initLabel(seal.x, seal.y, layer, 8, "印", seal.color);
            });
        },

        openMatch: function (match) {
            this._activeMatch = match;
            this._market = null;
            this._placingBet = false;
            this._selectedGame = null;
            this._draftNoticeTurn = null;
            this._refereeHistory = {};
            this._heldReplay = null;
            this._pendingReplay = null;
            this._inventory = [];
            this._draftScroll = null;
            this._mode = "detail";
            this.showBracketChrome(false);
            this._room = null;
            this._selectedHeroes = [];
            this._filter = 0;
            this._page = 0;
            this.renderDetail();
            this.requestMarket("state");
        },

        replay: function (game) {
            if (!this._activeMatch || this._pendingReplay || this._loadingArenaReplay) return;
            this._pendingReplay = {matchId:this._activeMatch.id, game:game};
            var self = this, pending = this._pendingReplay;
            this.scheduleOnce(function () {
                if (self._pendingReplay !== pending) return;
                self._pendingReplay = null;
                self.arenaReplayFailed();
            }, 12);
            Netty.shared().sendPackage("TournamentReplay", [pending.matchId, game]);
        },

        updateLiveHeader: function (url) {
            if (this._liveUrl === url) return;
            this._liveUrl = url;
            this._zoomButtons.forEach(function (zoom, index) {
                var offset = url ? -68 : 0;
                zoom.button.setPositionX(WINSIZE.width - 187 + index * 64 + offset);
                zoom.mark.setPositionX(offset);
            });
            var header = this._liveHeader;
            header.removeAllChildren();
            if (!url) return;
            var x = WINSIZE.width - 115, y = WINSIZE.height - 39;
            var hit = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, function () {
                if (cc.sys.openURL) cc.sys.openURL(url);
                else NumUnit.prompts(url);
            }, header);
            hit.setPosition(x, y);
            hit.setScale(.76);
            hit.setOpacity(0);
            header.addChild(hit);
            var red = cc.color(255, 0, 45, 255);
            this.drawPanel(header, x, y, 62, 40, red, red);
            var play = new cc.DrawNode();
            play.drawPoly([cc.p(x - 8, y - 10), cc.p(x + 11, y), cc.p(x - 8, y + 10)],
                cc.color(255, 255, 255, 255), 0, cc.color(255, 255, 255, 255));
            header.addChild(play);
            var dot = new cc.DrawNode();
            dot.setPosition(x + 37, y + 15);
            dot.drawDot(cc.p(0, 0), 5, cc.color(255, 48, 47, 255));
            header.addChild(dot, 5);
            dot.runAction(cc.repeatForever(cc.sequence(cc.scaleTo(.65, .5), cc.scaleTo(.65, 1))));
        },

        renderDetail: function () {
            var self = this, match = this._activeMatch, layer = this._bracketLayer;
            var cx = WINSIZE.width / 2, top = WINSIZE.height - 110;
            var panelWidth = Math.min(1040, WINSIZE.width - 88);
            layer.removeAllChildren();
            drawDetailFrame(layer,cx,(top+86)/2,panelWidth,top-74);
            NumUnit.initLabelYellow(cx, top - 11, layer, 25, roundName(match.round).toUpperCase() + " · BO" + match.bestOf);
            var names = match.slots.map(function (slot) {
                return slot.player ? "S" + slot.player.serverId + " · " + slot.player.name : "Chờ kết quả " + feederName(slot.winnerOf);
            });
            drawDetailScore(layer, cx, top - 52, names, match.score);
            var betEnded = match.winner >= 0 || this._market && this._market.status === "done";
            if (match.betsEnabled && !betEnded) this.drawBetCard(layer,names,cx,top,panelWidth,match.games.length > 0);

            var games = match.games;
            var selected = games.filter(function (game) { return game.game === self._selectedGame; })[0] || games[games.length - 1];
            if (selected) {
                this._selectedGame = selected.game;
                var spacing = Math.min(112, (panelWidth - 40) / games.length);
                games.forEach(function (game, index) {
                    var x = cx + (index - (games.length - 1) / 2) * spacing;
                    var active = game === selected;
                    var y = top - 105;
                    var tab = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, function () {
                        self._selectedGame = game.game;
                        self.renderDetail();
                    }, self);
                    var width = Math.min(84,spacing-9);
                    tab.setPosition(x,y);
                    tab.setScale(Math.min(.72, width / tab.width));
                    tab.setOpacity(0);
                    layer.addChild(tab);
                    var tabArt = new cc.DrawNode();
                    var palette = tournamentTeamColors[game.winner ? 1 : 0];
                    var edge = active ? cc.color(240,184,112) : tournamentColor(palette.ridge);
                    bracketPlate(tabArt,x,y,width,33,7,active ? cc.color(90,47,49) : cc.color(40,29,46),edge);
                    bracketPlate(tabArt,x,y,width-6,27,5,cc.color(0,0,0,0),
                        active ? cc.color(165,103,76) : cc.color(88,64,83));
                    tabArt.drawSegment(cc.p(x-width/2+9,y-16.5),cc.p(x+width/2-9,y-16.5),
                        active ? 1.5 : .8, tournamentColor(palette.metal));
                    layer.addChild(tabArt);
                    NumUnit.initLabel(x,y,layer,15,"Ván "+game.game,active ? cc.color(255,227,173) : cc.color(215,194,203));
                });
                var winner = match.slots[selected.winner] && match.slots[selected.winner].player;
                var winnerName = winner && winner.name ? winner.name : "Tuyển thủ";
                if (winnerName.length > 32) winnerName = winnerName.slice(0,31) + "…";
                var result = "Ván " + selected.game + " · " + winnerName + " thắng";
                if (selected.walkover) result += " · Xử thắng";
                NumUnit.initLabelYellow(cx, top - 155, layer, 19, result);
                this.loadGameLineup(selected);
                this.renderGameDraft(layer, selected, cx, top - 179, panelWidth);
            } else {
                var message = match.note ||
                    (match.waitingForReferee && match.winner < 0 && !match.canEnter ? "Chờ trọng tài mở phòng" : "Chưa có ván đấu.");
                NumUnit.initLabelYellow(cx, top - (match.betsEnabled ? 111 : 154), layer, 19, message);
                if (match.scheduledAt) {
                    var date = new Date(match.scheduledAt + 7 * 3600000);
                    NumUnit.initLabelYellow(cx, top - (match.betsEnabled ? 139 : 186), layer, 14,
                        "Lịch đấu " + date.toISOString().slice(0, 16).replace("T", " ") + " (UTC+7)");
                }
            }

            var actions = [];
            if (selected && !selected.walkover)
                actions.push(["Xem lại ván " + selected.game, function () { self.replay(selected.game); }]);
            if (match.canEnter && match.slots.every(function (slot) { return !!slot.player; }) && match.winner < 0)
                actions.push(["Vào phòng", function () { self.requestRoom("join"); }]);
            if (betEnded && this._market) actions.push([this._market.own ? "Xem phiếu" : "Kết quả cược", function () { self.openBetPopup(names); }]);
            var main = actions.filter(function (action) { return action[0] === "Vào phòng"; })[0] || actions[0];
            if (main) button(layer,cx,109,main[0],main[1],19).setScale(.94);
            actions.filter(function (action) { return action !== main; }).forEach(function (action, index) {
                var x = cx + (index === 0 ? -155 : 155);
                self.roomLink(layer,x,109,action[0],action[1]);
            });
        },

        requestMarket: function (action, payload) {
            if (this._mode !== "detail" || !this._activeMatch || !this._activeMatch.betsEnabled) return;
            Netty.shared().sendPackage("TournamentBet", [this._activeMatch.id, action, payload || {}]);
        },

        drawBetCard: function (layer, names, cx, top, panelWidth, compact) {
            var market = this._market;
            var self = this;
            var width = Math.min(compact ? 620 : 650, panelWidth - 36);
            var y = top - (compact ? 79 : 258);
            var colors = [cc.color(153, 208, 255), cc.color(255, 172, 153)];
            var state = market ? this.betStatus(market.status) : "Đang tải…";
            var ticket = market && market.own;
            this.drawPanel(layer, cx, y, width, compact ? 28 : 132, cc.color(30,25,45,242), cc.color(202,153,98));
            if (compact) {
                var summary = ticket ? this.betTicketText(ticket) : market ? state : "Đang tải…";
                NumUnit.initLabel(cx - 11, y, layer, 14, "Xu Cược  ·  " + summary, cc.color(246,217,171));
                if (ticket) this.roomLink(layer,cx + width/2 + 68,y,"Xem phiếu",function () { self.openBetPopup(names); });
                return;
            }
            NumUnit.initLabelYellow(cx,y+45,layer,20,"DỰ ĐOÁN THẮNG CẶP");
            NumUnit.initLabel(cx, y + 22, layer, 14, market ?
                state + "  ·  Số dư " + this.betNumber(market.balance) + " xu" : state, cc.color(219,194,171));
            if (!market) return;
            var barWidth = width - 50;
            var bars = new cc.DrawNode();
            this.drawBetShareBar(bars,cx,y-19.5,barWidth,7,market);
            layer.addChild(bars);
            colors.forEach(function (color, side) {
                var x = cx + (side ? 1 : -1) * barWidth / 4;
                NumUnit.initLabel(x,y-1,layer,17,self.betShareText(market,side),color);
            });
            if (market.canBet || ticket) {
                var label = ticket ? "Xem phiếu" : "Đặt xu";
                button(layer,cx,y - 44,label,function () { self.openBetPopup(names); },22).setScale(.61);
                if (ticket) NumUnit.initLabelYellow(cx - width/3, y-43, layer, 13, this.betTicketText(ticket));
                if (market.canAdd) button(layer, cx + width/3, y-44, "Đặt thêm xu", function () {
                    self.openAddBetPopup(names);
                }, 17).setScale(.72);
            } else if (market.status === "open") {
                NumUnit.initLabel(cx,y-44,layer,14,"Dành cho người xem",cc.color(208,184,185));
            }
        },

        betNumber: function (value) { return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, "."); },
        betRate: function (rate) { return rate === null ? "—" : "×" + rate.toFixed(2).replace(".", ","); },
        drawBetShareBar: function (node, x, y, width, height, market) {
            var total = market.totals[0] + market.totals[1];
            var start = x-width/2, end = x+width/2;
            var split = total ? start + width*market.totals[0]/total : x;
            var low = y-height/2, high = y+height/2;
            var blue = cc.color(77,153,227), red = cc.color(212,102,94);
            node.clear();
            node.drawRect(cc.p(start-1,low-1),cc.p(end+1,high+1),cc.color(15,13,24),.5,cc.color(148,111,137));
            if (split > start) node.drawRect(cc.p(start,low),cc.p(split,high),blue,0,blue);
            if (split < end) node.drawRect(cc.p(split,low),cc.p(end,high),red,0,red);
            if (split > start && split < end) node.drawSegment(cc.p(split,low-1),cc.p(split,high+1),.55,cc.color(249,216,180));
        },
        betShareText: function (market, side) {
            var total = market.totals[0] + market.totals[1];
            if (!total) return this.betRate(market.rates[side]);
            var left = Math.round(market.totals[0] * 100 / total);
            return (side ? 100-left : left) + "%  ·  " + this.betRate(market.rates[side]);
        },
        betStatus: function (status) {
            return {open:"Đang mở cược",locked:"Đã khóa cược",done:"Đã kết thúc",pending:"Chờ đủ tuyển thủ"}[status] || "";
        },
        betTicketText: function (ticket) {
            if (ticket.payout === null) return "Đã đặt " + this.betNumber(ticket.amount) + " xu";
            if (ticket.refunded) return "Hoàn " + this.betNumber(ticket.payout) + " xu";
            return "Đặt " + this.betNumber(ticket.amount) + " · Nhận " + this.betNumber(ticket.payout) + " xu";
        },

        openBetPopup: function (names) {
            if (this._betPopup || !this._market) return;
            var self = this, root = new cc.Layer(), market = this._market, ticket = market.own;
            var total = market.totals[0] + market.totals[1];
            var empty = !ticket && !market.canBet && !total;
            var placing = !ticket && market.canBet;
            var w = WINSIZE.width, h = WINSIZE.height, cx = w/2, cy = h/2;
            var width = Math.min(empty ? 386 : placing ? 600 : 510,w-24);
            var height = empty ? 161 : placing ? 356 : ticket ? 254 : 246;
            var top = cy+height/2, bottom = cy-height/2;
            var gold = cc.color(250,218,159), ink = cc.color(231,216,226), muted = cc.color(181,157,184);
            var clear = cc.color(0,0,0,0);
            this._betPopup = root;
            this.addChild(root,150);
            root.addChild(new cc.LayerColor(cc.color(7,8,18,193),w,h));
            cc.eventManager.addListener(cc.EventListener.create({event:cc.EventListener.TOUCH_ONE_BY_ONE,
                swallowTouches:true,onTouchBegan:function(){return true;}}),root);

            function plate(x,y,wide,tall,cut,fill,edge) {
                var node = new cc.DrawNode();
                bracketPlate(node,x,y,wide,tall,cut,fill,edge);
                root.addChild(node);
                return node;
            }
            function divider(y) {
                var node = new cc.DrawNode();
                var tint = cc.color(127,86,115);
                node.drawSegment(cc.p(cx-width/2+24,y),cc.p(cx-13,y),.6,tint);
                node.drawSegment(cc.p(cx+13,y),cc.p(cx+width/2-24,y),.6,tint);
                bracketDiamond(node,cx,y,3.8,cc.color(86,49,68),gold);
                root.addChild(node);
            }
            function label(x,y,size,text,color,maxWidth) {
                var line = NumUnit.initLabel(x,y,root,size,text,color);
                if (maxWidth && line.width > maxWidth) line.setScaleX(maxWidth/line.width);
                return line;
            }
            function close() {
                self._betPopup = null;
                self._updateBetPopup = null;
                root.removeFromParent(true);
            }
            function sideCard(index,x,y,wide,title,click) {
                var color = tournamentTeamColors[index];
                var frame = plate(x,y,wide,65,10,tournamentColor(color.base),tournamentColor(color.metal,174));
                if (click) {
                    var hit = NumUnit.initButtonUI(UiRes.button_small_up,UiRes.button_small_down,click,root);
                    hit.setPosition(x,y);
                    hit.setScaleX(wide/hit.width);
                    hit.setScaleY(65/hit.height);
                    hit.setOpacity(0);
                    root.addChild(hit);
                }
                label(x,y+12,17,title,tournamentColor(color.ink),wide-18);
                var rate = label(x,y-13,16,"",ink);
                return {rate:rate,frame:frame,x:x,y:y,width:wide};
            }

            plate(cx,cy-2,width+8,height+7,15,cc.color(8,8,16,212),clear);
            plate(cx,cy,width,height,14,cc.color(31,22,41,251),cc.color(183,129,149));
            plate(cx,cy,width-8,height-8,11,clear,cc.color(110,77,113));
            plate(cx,top-28,width-32,37,8,cc.color(51,30,52),cc.color(148,92,109));
            label(cx,top-27,24,ticket ? "Phiếu dự đoán" : placing ? "Đặt Xu Cược" : "Kết quả cược",gold);
            divider(top-51);

            if (empty) {
                label(cx,cy-3,17,"Cặp này chưa có lượt đặt xu.",ink);
                this.roomLink(root,cx,bottom+28,"Đóng",close);
                return;
            }
            if (ticket) {
                var team = tournamentTeamColors[ticket.side];
                plate(cx,top-79,width-54,34,8,tournamentColor(team.base),tournamentColor(team.metal));
                label(cx,top-79,17,names[ticket.side],tournamentColor(team.ink),width-80);
                var metrics = ["Đã đặt","Nhận về","Số dư"].map(function(text,index) {
                    var x = cx + (index-1)*(width-52)/3;
                    plate(x,cy-14,(width-76)/3,65,8,cc.color(22,18,33),cc.color(105,74,104));
                    label(x,cy,13,text,muted);
                    return label(x,cy-24,21,"",index===1 ? gold : ink);
                });
                var status = label(cx,bottom+52,13,"",muted);
                var add = button(root, cx + 91, bottom + 25, "Đặt thêm xu", function () {
                    if (!self._market.canAdd) return;
                    close();
                    self.openAddBetPopup(names);
                }, 17);
                add.setScale(.69);
                this.roomLink(root, cx - 91, bottom + 25, "Đóng", close);
                this._updateBetPopup = function(updated) {
                    if (!updated.own) return;
                    add.setVisible(!!updated.canAdd);
                    metrics[0].setString(self.betNumber(updated.own.amount)+" xu");
                    metrics[1].setString(updated.own.payout === null ? "—" : self.betNumber(updated.own.payout)+" xu");
                    metrics[2].setString(self.betNumber(updated.balance)+" xu");
                    status.setString(updated.own.refunded ? "Đã hoàn xu" :
                        updated.own.payout === null ? self.betStatus(updated.status) :
                        updated.own.payout > 0 ? "Đã cộng vào số dư" : "Dự đoán chưa đúng");
                };
                this._updateBetPopup(market);
                return;
            }

            var offset = (width-36)/4, cardWidth = (width-68)/2;
            if (!placing) {
                var winner = this._activeMatch.winner;
                label(cx,top-74,15,winner >= 0 ? names[winner] + " thắng cặp" : "Tỷ lệ khi khóa cược",muted,width-54);
                var cards = names.map(function(name,index) {
                    return sideCard(index,cx+(index?1:-1)*offset,cy-5,cardWidth,name);
                });
                var resultBar = new cc.DrawNode();
                root.addChild(resultBar);
                this.roomLink(root,cx,bottom+30,"Đóng",close);
                this._updateBetPopup = function(updated) {
                    self.drawBetShareBar(resultBar,cx,cy-57,width-52,10,updated);
                    cards.forEach(function(card,index) {
                        card.rate.setString(self.betShareText(updated,index));
                    });
                };
                this._updateBetPopup(market);
                return;
            }

            var side = -1;
            var balance = label(cx,top-75,16,"",muted);
            var selections = names.map(function(name,index) {
                return sideCard(index,cx+(index?1:-1)*offset,top-130,cardWidth,name,function() {
                    if (!self._market.canBet || self._placingBet) return;
                    side = index;
                    self._updateBetPopup(self._market);
                });
            });
            var pickBar = new cc.DrawNode();
            root.addChild(pickBar);
            var inputY = top-207;
            label(cx-119,inputY,17,"Số xu đặt",ink);
            plate(cx+29,inputY,174,34,7,cc.color(16,14,28),cc.color(124,86,113));
            var input = new cc.EditBox(cc.size(156,32),new cc.Scale9Sprite());
            input.setPosition(cx+29,inputY);
            var minBet = market.minBet || 100, maxBet = market.maxBet || 1000;
            input.setPlaceHolder(minBet + " – " + maxBet + " xu");
            input.setMaxLength(String(maxBet).length);
            if (cc.EDITBOX_INPUT_MODE_NUMERIC !== undefined) input.setInputMode(cc.EDITBOX_INPUT_MODE_NUMERIC);
            root.addChild(input,2);
            var presets = [minBet, 250, 500, maxBet];
            presets.forEach(function(amount,index){
                var x = cx+(index-1.5)*75, y = top-239;
                var hit = NumUnit.initButtonUI(UiRes.button_small_up,UiRes.button_small_down,function(){
                    if (!self._market.canBet || self._placingBet) return;
                    input.setString(String(amount));
                    self._updateBetPopup(self._market);
                },root);
                hit.setPosition(x,y);
                hit.setScale(.48);
                hit.setOpacity(0);
                root.addChild(hit);
                plate(x,y,60,26,6,cc.color(49,33,55),cc.color(134,92,113));
                label(x,y,14,String(amount),gold);
            });
            var message = label(cx,top-273,15,"",muted);
            this.roomLink(root,cx-93,bottom+27,"Đóng",close);
            var confirm = button(root,cx+93,bottom+27,"Đặt xu",function(){
                var value = input.getString().trim(), amount = Number(value);
                if (!self._market.canBet || self._placingBet) return;
                if (side < 0 || !/^\d+$/.test(value) || amount < minBet || amount > maxBet || amount > self._market.balance) {
                    self._updateBetPopup(self._market,"Chọn một bên và nhập " + minBet + "–" + maxBet + " xu trong số dư.");
                    return;
                }
                self._placingBet = true;
                self._updateBetPopup(self._market);
                self.requestMarket("place",{side:side,amount:amount});
                self.scheduleOnce(function(){
                    if (!self._placingBet) return;
                    self._placingBet = false;
                    if (self._updateBetPopup) self._updateBetPopup(self._market,"Chưa nhận phản hồi. Hãy thử lại.");
                },6);
            },22);
            confirm.setScale(.70);
            this._updateBetPopup = function(updated,error) {
                balance.setString("Số dư  ·  " + self.betNumber(updated.balance)+" xu");
                confirm.setEnabled(updated.canBet && !self._placingBet);
                self.drawBetShareBar(pickBar,cx,top-177,width-52,10,updated);
                selections.forEach(function(card,index){
                    var palette = tournamentTeamColors[index], selected = side===index;
                    card.frame.clear();
                    bracketPlate(card.frame,card.x,card.y,card.width,65,10,tournamentColor(palette.base),
                        selected ? gold : tournamentColor(palette.metal,174));
                    if (selected) bracketPlate(card.frame,card.x,card.y,card.width-6,59,8,clear,tournamentColor(palette.metal));
                    card.rate.setString(self.betShareText(updated,index));
                });
                var amount = Number(input.getString());
                var minRatePercent = updated.minRatePercent || 130, maxRatePercent = updated.maxRatePercent || 250;
                var hint = "Tỷ lệ " + self.betRate(minRatePercent / 100) + " đến " + self.betRate(maxRatePercent / 100) + " khi thắng.";
                if (side >= 0 && /^\d+$/.test(input.getString().trim()) && amount >= minBet && amount <= maxBet && amount <= updated.balance) {
                    var pool = updated.totals[0] + updated.totals[1];
                    var raw = Math.floor(amount * (pool + amount) / (updated.totals[side] + amount));
                    var estimate = Math.max(Math.ceil(amount * minRatePercent / 100), Math.min(raw, Math.floor(amount * maxRatePercent / 100)));
                    hint = "Nếu thắng, dự kiến nhận " + self.betNumber(estimate) + " xu cả gốc.";
                }
                message.setString(error || (self._placingBet ? "Đang gửi phiếu…" : updated.canBet ? hint : self.betStatus(updated.status)));
            };
            if (typeof input.setDelegate === "function") input.setDelegate({
                editBoxTextChanged:function(){self._updateBetPopup(self._market);}
            });
            this._updateBetPopup(market);
        },

        renderGameDraft: function (layer, game, cx, top, panelWidth) {
            var self = this, draft = game.draft || game.recoveredLineup;
            if (!draft) {
                var text = game.walkover ? (game.reason || "Ván này chưa có cấm chọn.") :
                    (game.lineupRequest ? "Đang đọc đội hình…" : "Không tìm được đội hình đã đấu.");
                NumUnit.initLabel(cx, top - 35, layer, 17, text, cc.color(211, 199, 182));
                return;
            }
            var width = (panelWidth - 48) / 2;
            var rowStep = (width - 34) / 5;
            var size = Math.min(54, rowStep - 10);
            var height = Math.min(236, top - 145);
            [0, 1].forEach(function (side) {
                var x = cx + (side ? 1 : -1) * (width / 2 + 9);
                var palette = tournamentTeamColors[side], ink = tournamentColor(palette.ink);
                drawDetailTeam(layer,x,top,width,height,palette);
                NumUnit.initLabel(x, top - height * .10, layer, 16, "Tướng chọn", ink);
                var picksY = top - height * .38;
                var picks = draft.picks[side];
                if (!picks.length) NumUnit.initLabel(x, picksY, layer, 14, "Chưa chọn tướng", ink);
                picks.forEach(function (id, index) {
                    var quality = recordedQuality(game, side, index);
                    var px = x + (index - (picks.length - 1) / 2) * rowStep;
                    if (!quality || quality > 18) self.drawPanel(layer, px, picksY, size + 6, size + 6,
                        cc.color(15, 14, 24), cc.color(131, 121, 139));
                    heroIcon(layer, px, picksY, id, quality && quality <= 18 ? quality : null, size);
                });
                NumUnit.initLabel(x, top - height * .65, layer, 15, "Tướng cấm", ink);
                if (!draft.bans) {
                    NumUnit.initLabel(x, top - height * .79, layer, 14, "Ván cũ chưa lưu tướng cấm", ink);
                    return;
                }
                var bans = draft.bans.filter(function (ban) { return ban.side === side; });
                if (!bans.length) NumUnit.initLabel(x, top - height * .79, layer, 14, "Chưa cấm tướng", ink);
                bans.forEach(function (ban, index) {
                    var px = x + (index - (bans.length - 1) / 2) * rowStep;
                    var y = top - height * .83, iconSize = Math.min(37, size);
                    var holder = new cc.DrawNode();
                    bracketPlate(holder,px,y,iconSize+6,iconSize+6,6,cc.color(16,13,24),tournamentColor(palette.metal,175));
                    layer.addChild(holder);
                    heroIcon(layer, px, y, ban.heroId, null, iconSize);
                });
            });
        },

        loadGameLineup: function (game, inRefereeRoom) {
            if (game.walkover || game.recoveredLineup || game.lineupRequest || game.lineupFailed) return;
            if (game.draft && game.draft.picks.every(function (team, side) {
                return team.every(function (_id, index) { return !!recordedQuality(game, side, index); });
            })) return;

            var self = this, match = this._activeMatch;
            var request = game.lineupRequest = ++nextLineupRequest;
            this.scheduleOnce(function () {
                if (game.lineupRequest !== request) return;
                game.lineupRequest = null;
                game.lineupFailed = true;
                if (self._activeMatch === match) self.updateLineupView(game, inRefereeRoom);
            }, 12);
            Netty.shared().sendPackage("TournamentReplay", [match.id, game.game, {lineupRequest:request}]);
        },

        showPastLineup: function (game, lineup) {
            try {
                if (lineup.unavailable) throw new Error("Missing recorded lineup");
                var bm = lineup.bm || getVideoBattleRecData(lineup.fight_data).bm;
                var model = BattleModle.getModleFromString(bm.split(","));
                var teams = [model.attackGroup, model.defenceGroup];
                game.recoveredLineup = {
                    picks: teams.map(function (team) { return team.map(function (unit) { return unit.hero.quality.hero_id; }); }),
                    qualities: teams.map(function (team) { return team.map(function (unit) { return unit.hero.quality.quality; }); })
                };
            } catch (error) {
                game.lineupFailed = true;
            }
            this.updateLineupView(game, this._mode === "room");
        },

        updateLineupView: function (game, inRefereeRoom) {
            if (inRefereeRoom) {
                if (this._mode === "room" && this._room.observer && this._room.draft) this.renderRoom();
            } else if (this._mode === "detail" && this._selectedGame === game.game) {
                this.renderDetail();
            }
        },

        requestRoom: function (action, payload) {
            if (!this._activeMatch || this._pendingRoom) return;
            this._pendingRoom = action;
            Netty.shared().sendPackage("TournamentRoom", [this._activeMatch.id, action, payload || {}]);
        },

        roomLink: function (layer, x, y, text, action) {
            var btn = NumUnit.initButtonUI(UiRes.button_small_up, UiRes.button_small_down, action, this);
            btn.setPosition(x,y);
            btn.setScale(.86);
            btn.setOpacity(0);
            layer.addChild(btn);
            this.drawPanel(layer, x, y, 120, 30, cc.color(53, 34, 48, 235), cc.color(196, 140, 109));
            NumUnit.initLabel(x, y, layer, 15, text, cc.color(250, 214, 163));
        },

        updateDraftClock: function (room) {
            var seconds = tournamentSeconds(room.draft.deadline, room.serverTime);
            this._draftTimerLabel.setString(tournamentClock(seconds));
            this._draftTimerLabel.setColor(seconds < 10 ? cc.color(255, 110, 111) : cc.color(255, 222, 164));
        },

        updateFaceoffClock: function (room) {
            if (!this._faceoffClock) return;
            var seconds = tournamentSeconds(room.deadline || this._faceoffStarting, room.serverTime);
            this._faceoffClock.setString(tournamentClock(seconds));
            this._faceoffClock.setColor(seconds < 10 ? cc.color(255, 121, 120) : cc.color(255, 223, 158));
        },

        renderFaceoff: function (layer, room, cx, top) {
            var self = this;
            var width = Math.min(300, (WINSIZE.width - 300) / 2);
            var cardY = top - 189, height = Math.min(285, top - 265);
            var startIn = !room.match.roundOpened && room.match.scheduledAt > room.serverTime ? room.match.scheduledAt : null;
            this._faceoffClock = null;
            this._faceoffStarting = startIn;
            NumUnit.initLabelYellow(cx, top - 24, layer, 24, room.phase === "between" ? "CHỜ VÁN TIẾP THEO" : "PHÒNG CHỜ THI ĐẤU");
            NumUnit.initLabel(cx, top - 51, layer, 15, roundName(room.match.round) + "  ·  BO" +
                room.match.bestOf + "  ·  Ván " + (room.games.length + 1), cc.color(235, 201, 165));
            room.match.slots.forEach(function (slot, side) {
                var player = slot.player, profile = room.profiles && room.profiles[side];
                var x = cx + (side ? 1 : -1) * (width / 2 + 96);
                var ink = side ? cc.color(255, 171, 161) : cc.color(155, 211, 255);
                var fill = side ? cc.color(66, 33, 48, 231) : cc.color(28, 45, 73, 231);
                var edge = side ? cc.color(192, 99, 113) : cc.color(93, 151, 208);
                var portraitY = cardY + height * .15;
                var portraitSize = Math.min(110, height * .4);
                self.drawPanel(layer, x, cardY, width, height, fill, edge);
                var name = player.name.length > 22 ? player.name.slice(0,21) + "…" : player.name;
                NumUnit.initLabel(x,cardY+height*.414,layer,21,name,ink);
                self.drawPanel(layer, x, portraitY, portraitSize + 14, portraitSize + 14, cc.color(23, 18, 34), edge);
                self.drawPanel(layer, x, portraitY, portraitSize + 7, portraitSize + 7, cc.color(0,0,0,0), ink);
                var sprite = profile && profile.icon ? gamePlayer.getIcon(profile.icon) : null;
                if (sprite && (sprite.charAt(0) !== "#" || cc.spriteFrameCache.getSpriteFrame(sprite.slice(1)))) {
                    var portrait = NumUnit.initImage(x, portraitY, sprite, layer);
                    portrait.setScale(portraitSize / portrait.width);
                } else NumUnit.initLabel(x, portraitY, layer, 36, player.name.charAt(0).toUpperCase(), ink);
                NumUnit.initLabel(x,cardY-height*.115,layer,14,"Máy chủ S" + player.serverId,ink);
                var guild = profile && profile.guildName ? "Bang hội · " + profile.guildName : "Chưa có bang hội";
                var guildLabel = NumUnit.initLabel(x,cardY-height*.224,layer,16,guild,cc.color(245,225,203));
                while (guildLabel.width > width-26 && guild.length > 12) {
                    guild = guild.slice(0,-1);
                    guildLabel.setString(guild+"…");
                }
                var ready = room.ready[side];
                var readyInk = ready ? cc.color(174, 251, 203) : cc.color(242, 199, 133);
                var readyY = cardY-height*.38;
                self.drawPanel(layer, x, readyY, 136, 29, ready ? cc.color(35, 74, 63) : cc.color(53, 36, 48), readyInk);
                var lamp = new cc.DrawNode();
                lamp.drawDot(cc.p(x-48,readyY), 5, readyInk);
                if (ready) lamp.drawDot(cc.p(x-48,readyY), 2, cc.color(236, 255, 231));
                layer.addChild(lamp);
                NumUnit.initLabel(x+7, readyY, layer, 15, ready ? "Sẵn sàng" : "Đang chờ", readyInk);
            });
            var seal = new cc.DrawNode(), gold = cc.color(232, 172, 109);
            var sealY = cardY + 46;
            seal.drawPoly([cc.p(cx-49,sealY),cc.p(cx,sealY-48),cc.p(cx+49,sealY),cc.p(cx,sealY+48)],
                cc.color(62, 32, 46, 245), 1.3, gold);
            seal.drawPoly([cc.p(cx-41,sealY),cc.p(cx,sealY-40),cc.p(cx+41,sealY),cc.p(cx,sealY+40)],
                cc.color(0,0,0,0), .65, cc.color(169, 90, 80));
            layer.addChild(seal);
            NumUnit.initLabelYellow(cx, sealY + 1, layer, 34, "VS");
            NumUnit.initLabelYellow(cx, sealY - 76, layer, 34, room.score.join("–"));
            var deadline = room.deadlineKind === "ready" && room.deadline || startIn;
            if (deadline) {
                var absentSide = room.ready[0] ? 1 : 0;
                var absent = room.side >= 0 ? (room.side === absentSide ? "Bạn" : "Đối thủ") : room.match.slots[absentSide].player.name;
                if (absent.length > 14) absent = absent.slice(0,13) + "…";
                NumUnit.initLabel(cx, sealY - 116, layer, 14, room.deadlineKind === "ready" ? absent + " bị xử thua sau" : "Mở trận sau", cc.color(255, 223, 158));
                this._faceoffClock = NumUnit.initLabel(cx, sealY - 143, layer, 30, "", cc.color(255, 223, 158));
                this.updateFaceoffClock(room);
            } else NumUnit.initLabel(cx, sealY - 117, layer, 14, "Chờ xác nhận sẵn sàng", cc.color(225, 196, 172));
            if (room.note)
                NumUnit.initLabel(cx, 148, layer, 15, room.note, cc.color(239, 209, 183));
            var previous = room.games[room.games.length - 1];
            var canReady = !startIn && room.side >= 0 && !room.ready[room.side];
            if (canReady) button(layer, cx, 107, "Sẵn sàng", function () { self.requestRoom("ready"); });
            if (previous && !previous.walkover) {
                var watch = function () { self.replay(previous.game); };
                if (canReady) this.roomLink(layer, cx - 156, 107, "Xem ván " + previous.game, watch);
                else button(layer, cx, 107, "Xem ván " + previous.game, watch).setScale(.91);
            }
        },

        flashDraftTurn: function (room, layer, x, y, width) {
            var key = room.match.id + ":" + room.games.length + ":" + room.draft.step;
            if (this._draftNoticeTurn === key) return;
            this._draftNoticeTurn = key;

            var glow = new cc.DrawNode();
            bracketPlate(glow,x,y,width+4,38,11,cc.color(0,0,0,0),cc.color(255,225,153));
            layer.addChild(glow);
            glow.runAction(cc.sequence(cc.fadeTo(.25, 70), cc.fadeTo(.2, 245), cc.fadeOut(.6),
                cc.callFunc(function () { glow.removeFromParent(true); })));
            this._draftTimerLabel.runAction(cc.sequence(cc.ScaleTo.create(.18, 1.12), cc.ScaleTo.create(.25, 1)));
        },

        renderRoom: function () {
            var self = this, room = this._room, layer = this._bracketLayer;
            var cx = WINSIZE.width / 2, top = WINSIZE.height - 108;
            var scrollPercent = 0;
            if (this._draftScroll && this._draftScroll.getParent()) {
                var overflow = this._draftScroll.getInnerContainerSize().height - this._draftScroll.height;
                scrollPercent = draftScrollPercent(this._draftScroll, overflow);
            }
            this._draftScroll = null;
            layer.removeAllChildren();
            var names = room.match.slots.map(function (slot) { return slot.player.name; });
            if(room.phase==="firstPick"){
                var mid=WINSIZE.height/2, first=room.games.length%2;
                NumUnit.initLabelYellow(cx,mid+138,layer,25,"Ván "+(room.games.length+1)+" · Chọn bên pick trước");
                NumUnit.initLabel(cx,mid+94,layer,18,room.observer?"Trọng tài chọn một bên để bắt đầu cấm chọn":"Đang chờ trọng tài chọn bên đi trước");
                this._firstClock=NumUnit.initLabelYellow(cx,mid+43,layer,32,Math.max(0,Math.ceil((room.deadline-room.serverTime)/1000))+" s");
                [0,1].forEach(function(side){
                    var col=cx+(side?150:-150);
                    NumUnit.initLabel(col,mid-6,layer,19,(side?"Đỏ · ":"Xanh · ")+names[side].slice(0,18),side?cc.color(255,155,142):cc.color(135,214,255));
                    if(room.observer)button(layer,col,mid-61,side?"Đỏ trước":"Xanh trước",function(){
                        if(self._pendingRoom==="state")self._pendingRoom=null;
                        self.requestRoom("firstPick",{side:side,deadline:room.deadline});
                    },18);
                });
                NumUnit.initLabel(cx,mid-127,layer,17,"Hết 60 giây, bên "+(first?"Đỏ":"Xanh")+" sẽ đi trước.");
                return;
            }
            this._heroTargets = [];
            this._draftTimerLabel = null;
            if (room.phase === "draft") {
                drawOrnateDraftFrame(layer,cx,(WINSIZE.height-14)/2,WINSIZE.width-10,WINSIZE.height-145);
            } else this.drawTournamentFrame(layer, cx, (WINSIZE.height - 17) / 2, WINSIZE.width - 28, WINSIZE.height - 155);
            if (room.observer) NumUnit.initLabelYellow(WINSIZE.width - 110, top + 12, layer, 15, "Trọng tài");
            if (room.phase === "waiting" || room.phase === "between") {
                this.renderFaceoff(layer, room, cx, top);
                return;
            }
            if (room.draft) {
                drawInsetPlate(layer,cx,top-22,119,47,10,cc.color(59,34,44),cc.color(233,179,113),cc.color(150,95,75));
                NumUnit.initLabelYellow(cx, top - 22, layer, 33, room.score.join("–"));
                NumUnit.initLabel(cx, top - 55, layer, 13, "BO" + room.match.bestOf + "  ·  VÁN " +
                    (room.games.length + 1), cc.color(214, 183, 151));
            } else this.drawSeries(layer, cx, top, names, room.score);
            var statusText = {locked:"Hai đội đã chốt đội hình", running:"Ván đấu đang diễn ra",
                done:"Cặp đấu đã kết thúc", admin:"Chờ quản trị viên xử lý"}[room.phase];
            if (statusText) {
                var statusY = top - 242;
                this.drawPanel(layer, cx, statusY, Math.min(465, WINSIZE.width - 70), 108,
                    cc.color(45, 27, 46, 239), cc.color(207, 151, 103));
                NumUnit.initLabelYellow(cx, statusY + 17, layer, 24, statusText);
                var sub = room.note;
                if (room.phase === "locked" && room.deadlineKind === "start") {
                    var seconds = tournamentSeconds(room.deadline, room.serverTime);
                    sub = "Ván 1 tự bắt đầu sau " + tournamentClock(seconds);
                }
                if (sub) NumUnit.initLabel(cx, statusY - 19, layer, 15, sub, cc.color(243, 208, 178));
            }
            if (room.canStart) button(layer, cx, 107, "Bắt đầu ván 1", function () { self.requestRoom("start"); }, 18);

            if (room.draft) {
                var drafting = room.phase === "draft";
                var refereeDraft = room.observer && drafting;
                [0, 1].forEach(function (side) {
                    var middle = Math.min(216, WINSIZE.width * .23);
                    var width = Math.min(410, (WINSIZE.width - middle - 52) / 2) - (drafting ? 22 : 0);
                    var x = cx + (side ? 1 : -1) * (width / 2 + middle / 2 + 8);
                    var team = room.draft.picks[side];
                    var active = drafting && room.draft.turn && room.draft.turn[1] === side;
                    var palette = (active ? activeDraftColors : tournamentTeamColors)[side];
                    var ink = tournamentColor(palette.ink);
                    var board = new cc.DrawNode();
                    var teamTop = top - (drafting ? 10 : 0);
                    var ridge = tournamentColor(palette.ridge);
                    if (drafting) {
                        bracketPlate(board,x,teamTop-50,width,100,9,
                            tournamentColor(palette.base,247),tournamentColor(palette.metal));
                    } else drawTeamFrame(board,x,teamTop+1,width,110,palette);
                    var railY = teamTop - 28;
                    board.drawSegment(cc.p(x-width/2+21,railY),cc.p(x+width/2-21,railY),.48,ridge);
                    layer.addChild(board);
                    var status = room.locked[side] ? "Đã chốt" : room.phase === "packing" ? "Đang chuẩn bị" : team.length + "/5";
                    var caption = names[side] + "  ·  " + status;
                    NumUnit.initLabel(x, teamTop - 15, layer, 17,
                        caption.length > 32 ? caption.slice(0, 31) + "…" : caption, ink);
                    if (drafting && room.draft.firstPickSide === side) {
                        var pickY = teamTop + 14;
                        drawInsetPlate(layer, x, pickY, 94, 23, 6, cc.color(81, 43, 44),
                            cc.color(249, 193, 109), cc.color(139, 84, 70));
                        NumUnit.initLabel(x, pickY, layer, 15, "Pick đầu", cc.color(255, 224, 174));
                    }
                    var stride = (width - 42) / 5;
                    var size = Math.min(58, stride - 8);
                    var slotY = teamTop - (drafting ? 64 : 65);
                    var qualities = room.draft.qualities && room.draft.qualities[side];
                    for (var slot = 0; slot < 5; slot++) {
                        var px = x + (slot - 2) * stride;
                        drawDraftLineupSlot(layer,px,slotY,size,team[slot],qualities && qualities[slot]);
                    }
                    var bans = room.draft.bans.filter(function (entry) { return entry.side === side; });
                    var banY = top - (refereeDraft ? 132 : side ? 112 : 83);
                    var banWidth = refereeDraft ? Math.min(width, 330) : middle - 10;
                    var banX = refereeDraft ? x : cx;
                    var left = banX - banWidth / 2;
                    var labelWidth = refereeDraft ? 74 : 70;
                    drawInsetPlate(layer,banX,banY,banWidth,refereeDraft ? 31 : 25,6,
                        tournamentColor(palette.base),tournamentColor(palette.metal),tournamentColor(palette.ridge));
                    NumUnit.initLabel(left + labelWidth / 2, banY, layer, 13, "Cấm " + bans.length + "/5", ink);
                    var banStep = (banWidth - labelWidth - 6) / 5;
                    bans.forEach(function (entry, i) {
                        heroIcon(layer, left + labelWidth + (i + .5) * banStep, banY, entry.heroId, null,
                            Math.min(refereeDraft ? 25 : 21, banStep - 3), !refereeDraft);
                    });
                });
                var turn = room.draft.turn;
                if (turn) {
                    var ownTurn = room.side === turn[1];
                    var turnY = top - (refereeDraft ? 107 : 147);
                    var turnWidth = refereeDraft ? Math.min(207, WINSIZE.width * .23 - 8) :
                        Math.min(414, WINSIZE.width * .47);
                    var turnPalette = activeDraftColors[turn[1]];
                    drawInsetPlate(layer,cx,turnY,turnWidth,refereeDraft ? 55 : 34,9,
                        ownTurn ? cc.color(81,43,44) : tournamentColor(turnPalette.base),
                        ownTurn ? cc.color(249,193,109) : tournamentColor(turnPalette.metal),
                        ownTurn ? cc.color(139,84,70) : tournamentColor(turnPalette.ridge));
                    var who = room.side >= 0 ? (ownTurn ? "Đến lượt bạn" : "Lượt đối thủ") : names[turn[1]];
                    if (refereeDraft && who.length > 13) who = who.slice(0,12) + "…";
                    var caption = who + " · " + (turn[0] === "ban" ? "Cấm " : "Chọn ") + turn[2] + " tướng";
                    NumUnit.initLabel(refereeDraft ? cx : cx - 35, turnY + (refereeDraft ? 14 : 0), layer,
                        refereeDraft ? 15 : 17, caption, cc.color(255, 224, 174));
                    self._draftTimerLabel = NumUnit.initLabel(refereeDraft ? cx : cx + turnWidth / 2 - 44,
                        turnY - (refereeDraft ? 10 : 0), layer, 24, "", cc.color(255, 222, 164));
                    self.updateDraftClock(room);
                    if (ownTurn) self.flashDraftTurn(room, layer, cx, turnY, turnWidth);
                    if (room.side >= 0) {
                        var inventory = this._inventory.filter(function (hero) { return !self._filter || hero.position === self._filter; });
                        inventory.sort(function (a, b) {
                            return b.quality - a.quality || b.level - a.level || a.id - b.id;
                        });
                        var canChoose = room.side === turn[1];
                        var filterNames = ["Tất cả", "Hàng trước", "Hàng giữa", "Hàng sau"];
                        var filterWidth = Math.min(125, WINSIZE.width * .16);
                        var width = Math.min(710, WINSIZE.width - filterWidth - 83);
                        var gridTop = top - 174, maxHeight = Math.max(54, gridTop - 109);
                        var gap = Math.min(119, (width - 25) / 5);
                        var tileSize = Math.min(91, gap - 14, maxHeight - 34);
                        var rowHeight = tileSize + 30, padding = 12;
                        var rows = Math.ceil(inventory.length / 5);
                        var visibleRows = Math.max(1, Math.floor((maxHeight - 4) / rowHeight));
                        var height = visibleRows * rowHeight + 4;
                        var bottom = gridTop - height;
                        var innerHeight = rows > visibleRows ? rows * rowHeight + padding + 4 : height;
                        var left = cx - (width + filterWidth + 18) / 2;
                        var filterX = left + width + 18 + filterWidth / 2;
                        var filterGap = Math.min(37, height / 4);
                        filterNames.forEach(function (name, index) {
                            var y = bottom + height - (index + .5) * filterGap;
                            var active = self._filter === index;
                            drawInsetPlate(layer,filterX,y,filterWidth,filterGap-5,7,
                                active ? cc.color(90,49,49) : cc.color(42,30,47),
                                active ? cc.color(233,178,113) : cc.color(126,90,106),
                                active ? cc.color(166,102,81) : cc.color(89,67,91));
                            NumUnit.initLabel(filterX, y, layer, 13, name, cc.color(242, 224, 204));
                            self._heroTargets.push({filter:index,x:filterX,y:y,width:filterWidth,size:filterGap-5});
                        });
                        drawInsetPlate(layer,left+width/2,bottom+height/2,width+10,height+8,13,
                            cc.color(27,34,54),cc.color(125,101,134),cc.color(65,65,92));
                        var scroll = ccui.ScrollView.create();
                        scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
                        scroll.setTouchEnabled(true);
                        scroll.setAnchorPoint(cc.p(0, 0));
                        scroll.setSize(cc.size(width, height));
                        scroll.setPosition(left, bottom);
                        scroll.setBounceEnabled(false);
                        scroll.setInnerContainerSize(cc.size(width, innerHeight));
                        layer.addChild(scroll);
                        self._draftScroll = scroll;
                        inventory.forEach(function (hero, index) {
                            var x = (width - 16) / 2 + (index % 5 - 2) * gap;
                            var y = innerHeight - padding - tileSize / 2 - Math.floor(index / 5) * rowHeight;
                            var selected = self._selectedHeroes.indexOf(hero.id) >= 0;
                            var ban = room.draft.bans.filter(function (item) { return item.heroId === hero.id; })[0];
                            var used = room.draft.used.indexOf(hero.id) >= 0;
                            var picked = room.draft.picks[0].indexOf(hero.id) >= 0 || room.draft.picks[1].indexOf(hero.id) >= 0;
                            var icon = Hero.getIconByHeroIdNQuality(hero.id, hero.quality);
                            if (!icon) return;
                            if (canChoose && room.draft.available.indexOf(hero.id) >= 0) {
                                var sprite = "#head_" + icon + ".jpg";
                                var face = NumUnit.initButtonUI(sprite, sprite, function () {
                                    if (self._pendingRoom || self._room.phase !== "draft" || self._room.draft.step !== room.draft.step) return;
                                    var i = self._selectedHeroes.indexOf(hero.id);
                                    if (i >= 0) self._selectedHeroes.splice(i, 1);
                                    else if (self._selectedHeroes.length < turn[2]) self._selectedHeroes.push(hero.id);
                                    self.renderRoom();
                                }, self);
                                face.setPosition(x, y);
                                face.setScale(tileSize / face.width);
                                scroll.addChild(face);
                                var frame = NumUnit.initImage(x, y, "#head_quality_" + hero.quality + ".png", scroll);
                                frame.setScale((tileSize + 2) / frame.width);
                            } else {
                                heroIcon(scroll, x, y, hero.id, hero.quality, tileSize, used || !!ban || !!picked);
                            }
                            if (UiRes.team_level) {
                                var level = NumUnit.initImage(x - tileSize * .31, y - tileSize * .34, UiRes.team_level, scroll);
                                level.setScale(.64);
                            }
                            NumUnit.initLabelYellow(x - tileSize * .31, y - tileSize * .34, scroll, 11, String(hero.level));
                            var title = hero.name || (Config.hero[hero.id] && Config.hero[hero.id].name) || "";
                            NumUnit.initLabel(x, y - tileSize / 2 - 13, scroll, 11,
                                title.length > 13 ? title.slice(0, 12) + "…" : title,
                                selected ? cc.color(255, 225, 153) : cc.color(231, 220, 216));
                            if (ban) {
                                var badge = NumUnit.initImage(x, y + tileSize / 3, "res/luan_vo/tean_ban" + (ban.side + 1) + ".png", scroll);
                                badge.setScale(tileSize * .88 / badge.width);
                            } else if (used || picked) {
                                NumUnit.initLabelYellow(x, y + tileSize / 4, scroll, 15, used ? "印" : "Đã chọn");
                            } else if (selected) {
                                drawDraftSelection(scroll, x, y, tileSize);
                            }
                        });
                        scroll.jumpToPercentVertical(scrollPercent);
                        if (innerHeight > height) {
                            drawDraftScrollBar(layer, scroll, left + width - 11, bottom, height, innerHeight - height);
                            NumUnit.initLabel(filterX, bottom + 17, layer, 12, "Kéo để xem thêm", cc.color(208, 184, 163));
                        }
                        if (canChoose && turn[0] === "ban" && room.draft.available.length === 0)
                            button(layer, cx, 85, "Bỏ qua cấm", function () {
                                self.requestRoom("choose", {step: room.draft.step, ids: []});
                            }).setScale(.75);
                        else if (canChoose && this._selectedHeroes.length === turn[2])
                            button(layer, cx, 85, "Xác nhận", function () {
                                self.requestRoom("choose", {step: room.draft.step, ids: self._selectedHeroes});
                            }).setScale(.75);
                    }
                }
            }
            var previous = room.games[room.games.length - 1];
            var replayGame = previous && !previous.walkover ? previous.game : null;
            if (room.phase === "packing" && room.draft) this.renderPreparation(layer, cx, top);
            else if (room.phase !== "draft" && replayGame) {
                var replayAction = function () { self.replay(replayGame); };
                if (room.canStart) this.roomLink(layer, cx - 157, 107, "Xem ván " + replayGame, replayAction);
                else button(layer, cx, 107, "Xem ván " + replayGame, replayAction).setScale(.91);
            }
            if (room.observer && room.draft && (room.phase === "draft" || room.phase === "packing") &&
                room.match.bestOf > 1 && room.games.length)
                this.renderRefereeHistory(layer, room, cx, top);
        },

        renderRefereeHistory: function (layer, room, cx, top) {
            var self = this;
            var headerY = top - 183;
            var bottom = room.phase === "packing" ? 168 : 108;
            var rowHeight = Math.min(60, (headerY - bottom - 22) / room.games.length);
            var portraitSize = Math.min(45, rowHeight - 9);
            var width = Math.min(900, WINSIZE.width - 78);
            var sideWidth = (width - 102) / 2;
            var step = Math.min(64, (sideWidth - 22) / 5);
            var palette = [
                {text: cc.color(154, 198, 244), fill: cc.color(26, 40, 61), border: cc.color(69, 107, 156)},
                {text: cc.color(236, 156, 149), fill: cc.color(55, 32, 47), border: cc.color(146, 85, 94)}
            ];
            if (portraitSize < 16) {
                bottom = 108;
                rowHeight = Math.min(60, (headerY - bottom - 22) / room.games.length);
                portraitSize = Math.min(45, rowHeight - 9);
            }
            NumUnit.initLabelYellow(cx, headerY, layer, 18, "TƯỚNG ĐÃ CHỌN Ở CÁC VÁN TRƯỚC");
            room.games.forEach(function (saved, index) {
                var game = self._refereeHistory[saved.game];
                if (!game) {
                    game = self._refereeHistory[saved.game] = {game:saved.game, walkover:saved.walkover};
                }
                game.draft = saved.draft;
                self.loadGameLineup(game, true);
                var draft = game.draft || game.recoveredLineup;
                var y = headerY - 22 - rowHeight * (index + .5);
                self.drawPanel(layer, cx, y, 78, Math.min(27, rowHeight - 4),
                    cc.color(53, 38, 50), cc.color(158, 112, 92));
                NumUnit.initLabelYellow(cx, y, layer, 14, "Ván " + saved.game);
                [0, 1].forEach(function (side) {
                    var colors = palette[side];
                    var x = cx + (side ? 1 : -1) * (sideWidth / 2 + 46);
                    self.drawPanel(layer, x, y, sideWidth, rowHeight - 4, colors.fill, colors.border);
                    var team = draft && draft.picks[side];
                    if (!team || !team.length) {
                        var status = game.lineupRequest ? "Đang đọc đội hình…" : "Chưa có đội hình";
                        NumUnit.initLabel(x, y, layer, 13, status, colors.text);
                        return;
                    }
                    team.forEach(function (id, position) {
                        var quality = recordedQuality(game, side, position);
                        var px = x + (position - (team.length - 1) / 2) * step;
                        if (!quality || quality > 18) self.drawPanel(layer, px, y, portraitSize + 4, portraitSize + 4,
                            cc.color(17, 16, 25), colors.border);
                        heroIcon(layer, px, y, id, quality && quality <= 18 ? quality : null, portraitSize);
                    });
                });
            });
        },

        updatePrepClock: function (room) {
            if (!room.deadline) return;
            var seconds = tournamentSeconds(room.deadline, room.serverTime);
            this._prepTimerLabel.setString(tournamentClock(seconds));
            this._prepTimerLabel.setColor(seconds < 10 ? cc.color(255, 110, 111) : cc.color(255, 222, 164));
        },

        renderPreparation: function (layer, cx, top) {
            var self = this, room = this._room;
            var remaining = room.deadline ? Math.max(0, Math.ceil((room.deadline - room.serverTime) / 1000)) : null;
            var width = Math.min(735, WINSIZE.width - 80);
            this.drawPanel(layer, cx, top - 153, width, 31, cc.color(51, 36, 53), cc.color(158, 112, 92));
            NumUnit.initLabel(cx - (room.deadline ? 42 : 0), top - 153, layer, 17, "CHUẨN BỊ ĐỘI HÌNH", cc.color(255, 224, 174));
            this._prepTimerLabel = NumUnit.initLabel(cx + 94, top - 153, layer, 22, "", cc.color(255, 222, 164));
            this.updatePrepClock(room);
            var packing = room.side >= 0 && !room.locked[room.side] && remaining !== 0;
            var footerY = 104;
            if (!packing) {
                if (room.side >= 0 && room.locked[room.side])
                    NumUnit.initLabelYellow(cx, top - 196, layer, 15, "Đã chốt đội hình · Đang chờ");
                return;
            }

            var ids = room.draft.picks[room.side];
            if (ids.indexOf(this._prepHero) < 0) this._prepHero = ids[0];
            var gap = width / 5;
            var contentScale = Math.max(.55, Math.min(1, (top - 323) / 187));
            var tileHeight = 84 * contentScale;
            var tileY = top - 176 - tileHeight / 2;
            ids.forEach(function (id, index) {
                var config = Config.hero[id], label = config ? config.name : String(id);
                var x = cx + (index - (ids.length - 1) / 2) * gap;
                var active = self._prepHero === id;
                self.drawPanel(layer, x, tileY, gap - 8, tileHeight,
                    active ? cc.color(69, 45, 59) : cc.color(32, 29, 48),
                    active ? cc.color(238, 183, 108) : cc.color(100, 81, 112));
                var owned = self._inventory.filter(function (hero) { return hero.id === id; })[0];
                var quality = owned ? owned.quality : 1;
                var icon = Hero.getIconByHeroIdNQuality(id, quality);
                if (icon) {
                    var portraitY = tileY + 9 * contentScale;
                    var portrait = NumUnit.initImage(x, portraitY, "#head_" + icon + ".jpg", layer);
                    portrait.setScale(48 * contentScale / portrait.width);
                    if (owned) {
                        var frame = NumUnit.initImage(x, portraitY, "#head_quality_" + quality + ".png", layer);
                        frame.setScale(50 * contentScale / frame.width);
                    }
                }
                NumUnit.initLabel(x, tileY - 27 * contentScale, layer, Math.max(9, 12 * contentScale),
                    label.length > 14 ? label.slice(0, 13) + "…" : label, cc.color(245, 225, 202));
                self._heroTargets.push({prepId:id, x:x, y:tileY, width:gap-8, size:tileHeight});
            });

            var selected = Config.hero[this._prepHero];
            var equipmentY = tileY - tileHeight / 2 - 55 * contentScale;
            var equipmentWidth = Math.min(width, 515);
            this.drawPanel(layer, cx, equipmentY, equipmentWidth, 80 * contentScale,
                cc.color(37, 29, 47), cc.color(124, 92, 104));
            NumUnit.initLabel(cx, equipmentY + 23 * contentScale, layer, Math.max(10, 14 * contentScale),
                "Trang bị · " + (selected ? selected.name : ""), cc.color(221, 186, 151));
            ["Bí Kíp", "Ngọc", "Nhẫn Cụ"].forEach(function (label, index) {
                button(layer, cx + (index - 1) * Math.min(126, equipmentWidth / 4),
                    equipmentY - 8 * contentScale, label, function () {
                    self.openPreparationEditor(index);
                }).setScale(.73 * contentScale);
            });
            button(layer, cx, footerY, "Chốt đội hình", function () {
                if (self.canEditPreparation()) self.requestRoom("lock", {confirmPreparation:true});
            }, 18).setScale(.93);
        },

        canEditPreparation: function () {
            var room = this._room;
            return room && room.phase === "packing" && room.side >= 0 && !room.locked[room.side] &&
                (!room.deadline || room.deadline > room.serverTime) &&
                !(this._prepEditor && this._prepEditor.getParent());
        },

        openPreparationEditor: function (kind) {
            if (!this.canEditPreparation()) return;
            var room = this._room;
            var ids = room.draft.picks[room.side];
            var selectedHero = gamePlayer.findHeroById(this._prepHero);
            if (!selectedHero || ids.indexOf(this._prepHero) < 0) {
                NumUnit.prompts("Chưa tải được tướng. Hãy chọn lại tướng để chỉnh trang bị.");
                return;
            }
            var heroes = ids.map(function (id) { return gamePlayer.findHeroById(id); }).filter(Boolean);
            var index = heroes.indexOf(selectedHero);
            if (index < 0) { heroes.push(selectedHero); index = heroes.length - 1; }
            var editor;
            if (kind === 0) {
                editor = new SchoolView();
                editor._select = SchoolConst.TAB_INLAY;
                var show = editor.onShowLayer, selected = heroes[index], initialized = false;
                editor.onShowLayer = function () {
                    show.apply(this, arguments);
                    if (!initialized && this._inlayLayer) {
                        this._inlayLayer.onSelectHero(null, selected);
                        var inventory=this._inlayLayer;
                        inventory._arenaInventory=true;
                        inventory._curEquipedTacticRenders.forEach(function(slot){
                            slot.onSelect=function(){
                                if(inventory._swapPending || inventory._swapBoard || !inventory.isVisible())return;
                                if(!editor.getParent() || owner._room.phase!=="packing" || owner._room.locked[owner._room.side])return;
                                inventory.onTacticSelect(null,this._pos,this._data);
                            };
                        });
                        initialized = true;
                    }
                };
            } else if (kind === 1) editor = new PartnerGem(heroes, index);
            else editor = new PartnerNinjaTool(heroes, index);
            var owner = this;
            var close = editor.onClose;
            var exit = editor.onExit;
            var restore = function () {
                if (owner._prepEditor === editor) owner._prepEditor = null;
            };
            editor.onClose = function () {
                try { return close.apply(this, arguments); }
                finally { restore(); }
            };
            editor.onExit = function () {
                try { return exit.apply(this, arguments); }
                finally { restore(); }
            };
            this._prepEditor = editor;
            try { this.addChild(editor, 100); }
            catch (error) {
                restore();
                cc.log("Luận Võ: " + error);
                NumUnit.prompts("Không mở được trang bị. Hãy thử lại.");
            }
        },

        closeExpiredPreparationEditor: function () {
            var editor = this._prepEditor;
            if (!editor || !editor.getParent()) return;
            var room = this._room;
            if (room.phase !== "packing" || room.locked[room.side] ||
                room.deadline && room.deadline <= room.serverTime) {
                editor.onClose();
                this._prepEditor = null;
            }
        },

        showArenaLoading: function (canRetry) {
            var self = this, layer = this._bracketLayer;
            layer.removeAllChildren();
            var cx = WINSIZE.width / 2, cy = WINSIZE.height / 2;
            this.drawPanel(layer, cx, cy, Math.min(450, WINSIZE.width - 50), 122,
                cc.color(34, 24, 43), cc.color(180, 132, 91));
            NumUnit.initLabelYellow(cx, cy + 20, layer, 20, canRetry ? "Chưa tải được cảnh đấu" : "Đang tải cảnh đấu Arena…");
            if (canRetry) button(layer, cx, cy - 22, "Tải lại", function () {
                self.showArenaLoading(false);
                self.replay(self._heldReplay);
            }).setScale(.8);
        },

        arenaReplayFailed: function () {
            this._loadingArenaReplay = false;
            if (this._mode === "bracket") return;
            if (this._heldReplay) this.showArenaLoading(true);
            else NumUnit.prompts("Không tải được phát lại. Hãy thử lại.");
        },

        playReplay: function (history) {
            var self = this, match = this._activeMatch, finished = false;
            function fail(error) {
                if (finished) return;
                finished = true;
                if (error) cc.log("Luận Võ Arena: " + error);
                if (self._activeMatch === match) self.arenaReplayFailed();
                else self._loadingArenaReplay = false;
            }
            this._loadingArenaReplay = true;
            this.scheduleOnce(function () { fail("timeout"); }, 18);
            try {
                var data = getVideoBattleRecData(history.fight_data);
                if (!data || !data.bm) throw new Error("Replay data unavailable");
                var bm = BattleModle.getModleFromString(data.bm.split(","));
                bm.atk_name = history.atk_name;
                bm.def_name = history.def_name;
                bm.atk_lv = history.atk_lv;
                bm.def_lv = history.def_lv;
                bm.isAttackAvatar = Netty.isHistoryAttacker(history);
                var replay = new ReplayData(bm);
                replay.data = data;
                bm.replaydata = replay;
                bm.result = data.result;
                bm.resetForReplay();
                bm._luanVoReplay = true;
                var bg = luanVoBattleBackground;
                var resources = Loading.filterRes(NumUnit.prepareLoadingRes([bm]).concat(res_fight, [bg]));
                function enter(error) {
                    if (finished) return;
                    if (error) { fail(error); return; }
                    if (!self.getParent() || self._activeMatch !== match) { fail(); return; }
                    try {
                        var scene = new ReplayScene();
                        scene.setReplayData(bg, bm, false);
                        cc.director.runScene(scene);
                        finished = true;
                        self._loadingArenaReplay = false;
                    } catch (error) { fail(error); }
                }
                if (resources.length) cc.loader.load(resources, function () {}, enter);
                else enter();
            } catch (error) { fail(error); }
        },

        onExit: function () {
            EventDispatcher.shared().removeListenerByDelgate(this);
            this._super();
        }
    });

    LuanVoBracketView.prototype.openAddBetPopup = function (names) {
        var self = this;
        var market = this._market;
        if (this._betPopup || !market || !market.canAdd || !market.own) return;
        var popup = new cc.Layer();
        var ticketSide = market.own.side;
        var w = WINSIZE.width, h = WINSIZE.height, cx = w / 2, cy = h / 2;
        var width = Math.min(550, w - 28), height = 315, top = cy + height / 2, bottom = cy - height / 2;
        var gold = cc.color(255, 221, 160), ink = cc.color(232, 215, 228);
        var team = tournamentTeamColors[ticketSide];
        var attempt;
        this._betPopup = popup;
        this.addChild(popup, 150);
        popup.addChild(new cc.LayerColor(cc.color(7, 8, 18, 193), w, h));
        cc.eventManager.addListener(cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE, swallowTouches: true,
            onTouchBegan: function () { return true; }
        }), popup);

        drawInsetPlate(popup, cx, cy, width, height, 12, cc.color(31, 22, 41), cc.color(183, 129, 149), cc.color(110, 77, 113));
        NumUnit.initLabel(cx, top - 25, popup, 23, "Đặt thêm Xu Cược", gold);
        drawInsetPlate(popup, cx, top - 62, width - 54, 30, 7,
            tournamentColor(team.base), tournamentColor(team.metal), tournamentColor(team.ridge));
        var teamName = NumUnit.initLabel(cx, top - 62, popup, 17, names[ticketSide], tournamentColor(team.ink));
        if (teamName.width > width - 82) teamName.setScaleX((width - 82) / teamName.width);
        var summary = NumUnit.initLabel(cx, top - 98, popup, 16, "", ink);
        var input = new cc.EditBox(cc.size(150, 31), new cc.Scale9Sprite());
        var inputY = top - 137;
        NumUnit.initLabel(cx - 111, inputY, popup, 16, "Số xu thêm", ink);
        drawInsetPlate(popup, cx + 33, inputY, 160, 33, 7, cc.color(16, 14, 28), cc.color(124, 86, 113), cc.color(76, 51, 70));
        input.setPosition(cx + 33, inputY);
        input.setPlaceHolder("Nhập số xu");
        input.setMaxLength(4);
        if (cc.EDITBOX_INPUT_MODE_NUMERIC !== undefined) input.setInputMode(cc.EDITBOX_INPUT_MODE_NUMERIC);
        popup.addChild(input, 2);

        function capacity(current) {
            return current && current.canAdd && current.own && current.own.side === ticketSide ?
                Math.max(0, Math.min((current.maxBet || 1000) - current.own.amount, current.balance)) : 0;
        }

        var choices = [100, 250, 500, null].map(function (preset, index) {
            return button(popup, cx + (index - 1.5) * Math.min(95, width / 5), top - 171,
                preset ? "+" + preset : "Tối đa", function () {
                    var amount = preset || capacity(self._market);
                    if (self._placingBet || amount > capacity(self._market) || amount < 1) return;
                    input.setString(String(amount));
                    refresh(self._market);
                }, 16);
        });
        choices.forEach(function (choice) { choice.setScale(.65); });
        var hint = NumUnit.initLabel(cx, bottom + 74, popup, 15, "", ink);
        this.roomLink(popup, cx - 96, bottom + 32, "Đóng", function () {
            if (self._placingBet) return;
            self._betPopup = null;
            self._updateBetPopup = null;
            popup.removeFromParent(true);
        });
        var confirm = button(popup, cx + 96, bottom + 32, "Đặt thêm xu", function () {
            var current = self._market, value = input.getString().trim(), amount = Number(value);
            if (self._placingBet || !capacity(current)) return;
            if (!/^\d+$/.test(value) || amount < 1 || amount > capacity(current)) {
                refresh(current, "Nhập từ 1 đến " + self.betNumber(capacity(current)) + " xu.");
                return;
            }
            if (!attempt || attempt.amount !== amount || attempt.previousAmount !== current.own.amount) {
                attempt = { side: ticketSide, amount: amount, previousAmount: current.own.amount,
                    requestId: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + "-" + Math.random().toString(36).slice(2) };
            }
            self._placingBet = true;
            refresh(current);
            self.requestMarket("add", attempt);
            self._betTopupTimer = (self._betTopupTimer || 0) + 1;
            var timer = self._betTopupTimer;
            self.scheduleOnce(function () {
                if (self._betPopup !== popup || self._betTopupTimer !== timer || !self._placingBet) return;
                self._placingBet = false;
                refresh(self._market, "Chưa nhận phản hồi. Hãy kiểm tra lại tổng xu.");
                self.requestMarket("state");
            }, 6);
        }, 16);
        confirm.setScale(.88);

        function refresh(current, error) {
            var room = capacity(current), own = current && current.own;
            var cap = current && current.maxBet || 1000;
            summary.setString("Đã đặt " + self.betNumber(own ? own.amount : 0) + "/" + self.betNumber(cap) +
                " xu  ·  Số dư " + self.betNumber(current ? current.balance : 0) + " xu");
            var amount = Number(input.getString());
            var projected = amount >= 1 && amount <= room && /^\d+$/.test(input.getString().trim());
            var text = room ? projected ? "Tổng sau khi đặt thêm: " + self.betNumber(own.amount + amount) + " xu." :
                "Có thể đặt thêm tối đa " + self.betNumber(room) + " xu." :
                own && own.amount >= cap ? "Phiếu đã đạt mức tối đa." :
                current && current.status === "open" ? "Bạn hiện chưa thể đặt thêm." : "Kèo đã khóa.";
            confirm.setEnabled(!self._placingBet && room > 0);
            choices.forEach(function (choice, index) {
                choice.setEnabled(!self._placingBet && room >= ([100, 250, 500, 1][index]));
            });
            hint.setString(error || (self._placingBet ? "Đang cộng thêm xu vào phiếu…" : text));
        }
        this._updateBetPopup = refresh;
        if (typeof input.setDelegate === "function") {
            input.setDelegate({ editBoxTextChanged: function () { refresh(self._market); } });
        }
        input.setString(String(Math.min(100, capacity(market))));
        refresh(market);
    };

    var betCoinArt = "res/luan_vo/xu-cuoc.png";
    var betLeaderboardRow = "res/luan_vo/team_name_frame.png";

    function sizeBetArt(parent, path, x, y, width, height) {
        var sprite = NumUnit.initImage(x, y, path, parent);
        sprite.setScaleX(width / sprite.width);
        sprite.setScaleY(height / sprite.height);
        return sprite;
    }

    LuanVoBracketView.prototype.initBetLeaderboard = function () {
        var self = this;
        this._betRankButton = button(this, 100, 33, "BXH Xu Cược", function () {
            self.openBetLeaderboard();
        }, 17);
        this._betRankButton.setLocalZOrder(5);
        this._betRankButton.setVisible(false);
    };

    LuanVoBracketView.prototype.openBetLeaderboard = function () {
        if (!this._betRankingEnabled || this._mode !== "bracket" || this._rankPopup) return;
        var self = this;
        var popup = new cc.Layer();
        this._rankPopup = popup;
        this.addChild(popup, 100);
        cc.eventManager.addListener(cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE, swallowTouches: true,
            onTouchBegan: function () { return true; }
        }), popup);

        var cx = WINSIZE.width / 2, cy = WINSIZE.height / 2;
        var width = Math.min(870, WINSIZE.width - 44), height = Math.min(500, WINSIZE.height - 42);
        var top = cy + height / 2, bottom = cy - height / 2, left = cx - width / 2;
        var gold = cc.color(255, 218, 137), ivory = cc.color(241, 229, 211), soft = cc.color(191, 205, 215);
        var col = [.085, .318, .578, .743, .908].map(function (fraction) { return left + width * fraction; });
        var rowHeight = 31, perPage = Math.max(1, Math.floor((height - 173) / rowHeight));
        var content = new cc.Node();
        var rows, page = 0, loading = false, error = "", requestNumber = 0;

        popup.addChild(new cc.LayerColor(cc.color(9, 7, 19, 188), WINSIZE.width, WINSIZE.height));
        var background = sizeBetArt(popup, "res/luan_vo/shinobi-duel.png", cx, cy, width - 26, height - 23);
        background.setColor(cc.color(86, 75, 100));
        sizeBetArt(popup, draftOrnateFrame, cx, cy, width, height);
        sizeBetArt(popup, "#panel_normal_title.png", cx, top - 37, width * .72, 43);
        sizeBetArt(popup, betCoinArt, cx - 113, top - 37, 26, 26);
        NumUnit.initLabel(cx + 13, top - 37, popup, 24, "BXH XU CƯỢC", gold);
        sizeBetArt(popup, betLeaderboardRow, cx, top - 84, width - 53, 27);
        ["Hạng", "Nhân vật", "Xu kiếm được", "Tổng xu nhận", "Cược đúng"].forEach(function (title, i) {
            NumUnit.initLabel(col[i], top - 84, popup, 15, title, gold);
        });
        popup.addChild(content);
        NumUnit.initLabel(cx, bottom + 57, popup, 13, "Xếp theo xu thắng sau khi trừ gốc của các phiếu thắng.", soft);
        NumUnit.initBtnClose(left + width - 26, top - 27, popup, function () {
            self._rankPopup = null;
            self._updateBetLeaderboard = null;
            popup.removeFromParent(true);
        });

        var prev = button(popup, cx - 96, bottom + 31, "Trước", function () {
            page--;
            render();
        }, 17);
        var next = button(popup, cx + 96, bottom + 31, "Sau", function () {
            page++;
            render();
        }, 17);
        var refresh = button(popup, left + width - 101, bottom + 31, "Làm mới", request, 17);
        prev.setScale(.62);
        next.setScale(.62);
        refresh.setScale(.69);
        var pageLabel = NumUnit.initLabel(cx, bottom + 31, popup, 14, "", ivory);

        function render() {
            content.removeAllChildren();
            var total = Math.max(1, Math.ceil((rows ? rows.length : 0) / perPage));
            page = Math.max(0, Math.min(page, total - 1));
            prev.setEnabled(!loading && page > 0);
            next.setEnabled(!loading && page + 1 < total);
            refresh.setEnabled(!loading);
            pageLabel.setString(rows && rows.length ? (page + 1) + " / " + total : "");
            if (loading || error || !rows || !rows.length) {
                NumUnit.initLabel(cx, cy, content, 18, loading ? "Đang tải bảng xếp hạng…" :
                    error || "Chưa có lượt cược đúng đã quyết toán.", ivory);
                return;
            }
            rows.slice(page * perPage, (page + 1) * perPage).forEach(function (row, index) {
                var rank = page * perPage + index + 1, y = top - 115 - index * rowHeight;
                var strip = sizeBetArt(content, betLeaderboardRow, cx, y, width - 53, 28);
                if (rank > 3) strip.setColor(cc.color(154, 168, 163));
                var medal = [gold, cc.color(221, 234, 251), cc.color(243, 170, 121)][rank - 1] || ivory;
                NumUnit.initLabel(col[0], y, content, rank <= 3 ? 19 : 15, String(rank), medal);
                var name = "S" + row.serverId + " · " + (row.name || "ID " + row.playerId);
                var label = NumUnit.initLabel(col[1], y, content, 15, name, ivory);
                if (label.width > width * .28) label.setScale(width * .28 / label.width);
                NumUnit.initLabel(col[2], y, content, 16, self.betNumber(row.earned), gold);
                NumUnit.initLabel(col[3], y, content, 15, self.betNumber(row.received), ivory);
                NumUnit.initLabel(col[4], y, content, 15, self.betNumber(row.correct), ivory);
            });
        }
        function request() {
            var current = ++requestNumber;
            loading = true;
            error = "";
            render();
            Netty.shared().sendPackage("TournamentBet", ["", "leaderboard", {}]);
            self.scheduleOnce(function () {
                if (self._rankPopup === popup && requestNumber === current && loading) {
                    loading = false;
                    error = "Chưa nhận phản hồi. Hãy bấm Làm mới.";
                    render();
                }
            }, 7);
        }
        this._updateBetLeaderboard = function (data) {
            loading = false;
            error = data.error ? "Không tải được BXH Xu Cược. Hãy bấm Làm mới." : "";
            rows = Array.isArray(data.rows) ? data.rows : [];
            render();
        };
        request();
    };

    var LuanVoReturnScene = MainScene.extend({
        onEnter: function () {
            this._super();
            // ReplayScene.cleanup removes touch listeners before the next scene enters.
            this.addChild(new LuanVoBracketView(), 9998);
        }
    });

    var closeArenaReplay = PkVideoEndView.prototype.onClose;
    PkVideoEndView.prototype.onClose = function () {
        if (!this._bm || !this._bm._luanVoReplay) return closeArenaReplay.apply(this, arguments);
        if (this._leavingLuanVoReplay) return;
        this._leavingLuanVoReplay = true;
        Loading.loadRes(res_main, function () {
            cc.director.runScene(new LuanVoReturnScene());
        });
    };

    var repeatArenaReplay = PkVideoEndView.prototype.onAgain;
    PkVideoEndView.prototype.onAgain = function () {
        var previous = this._bm;
        if (!previous || !previous._luanVoReplay) return repeatArenaReplay.apply(this, arguments);
        if (this._leavingLuanVoReplay) return;
        var data = previous.replaydata.data;
        var bm = BattleModle.getModleFromString(data.bm.split(","));
        bm.atk_name = previous.atk_name;
        bm.def_name = previous.def_name;
        bm.atk_lv = previous.atk_lv;
        bm.def_lv = previous.def_lv;
        bm.isAttackAvatar = previous.isAttackAvatar;
        bm.replaydata = new ReplayData(bm);
        bm.replaydata.data = data;
        bm.result = data.result;
        bm.resetForReplay();
        bm._luanVoReplay = true;
        var bg = luanVoBattleBackground;
        var resources = NumUnit.prepareLoadingRes([bm]).concat(res_fight, [bg]);
        this._leavingLuanVoReplay = true;
        Loading.loadRes(resources, function () {
            var scene = new ReplayScene();
            scene.setReplayData(bg, bm, false);
            cc.director.runScene(scene);
        });
    };


    CrossBattleChoose.prototype.init_bg = function () {
        var self = this;
        var bg = NumUnit.initImage(WINSIZE.width / 2, WINSIZE.height / 2, "#cs_aboard.png", this);
        NumUnit.initBtnClose(bg.x + bg.width / 2 - 10, bg.y + bg.height / 2 - 10, this, this.onClose);
        var entries = [
            [100, "1v1", function () { self.choose1v1(); }],
            [255, "XS 3v3", function () { self.choose3v3(); }],
            [410, "Luận Võ", function () {
                var scene = cc.director.getRunningScene();
                var tournament = new LuanVoBracketView();
                self.onClose();
                scene.addChild(tournament, 9998);
            }],
            [565, "7v7", function () { self.choose7v7(); }],
            [720, "Boss", function () { self.chooseBoss(); }]
        ];
        entries.forEach(function (entry) {
            button(bg, entry[0] * bg.width / 826, 100, entry[1], entry[2]);
        });
    };
})();

(function () {
    if (typeof MainSceneLayer === "undefined" || !MainSceneLayer.prototype.initBg || !MainSceneLayer.prototype.update) return;
    var initBg = MainSceneLayer.prototype.initBg, update = MainSceneLayer.prototype.update;
    var ink = [
        cc.color(217, 241, 255, 145),
        cc.color(244, 251, 255, 230),
        cc.color(255, 255, 255, 255)
    ];
    function drawSnow(state, dt) {
        state.elapsed += dt;
        var canvas = state.node;
        canvas.clear();
        for (var i = 0; i < state.flakes.length; i++) {
            var f = state.flakes[i];
            f.x += (18 + 20 * Math.sin(state.elapsed * 1.15 + f.phase)) * dt;
            f.y -= f.speed * dt;
            if (f.y < -6) { f.y = state.height + 6; f.x = Math.random() * state.width; }
            if (f.x > state.width + 6) f.x = -6;
            if (f.x < -6) f.x = state.width + 6;
            var point = cc.p(f.x, f.y);
            canvas.drawDot(point, f.radius + .8, ink[0]);
            canvas.drawDot(point, f.radius, ink[f.bright ? 2 : 1]);
        }
    }
    MainSceneLayer.prototype.initBg = function () {
        var result = initBg.apply(this, arguments);
        if (!cc.DrawNode || !cc.DrawNode.create || this._noelSnowLayer) return result;
        var state = { node: cc.DrawNode.create(), width: WINSIZE.width, height: WINSIZE.height, elapsed: 0, flakes: [] };
        for (var i = 0; i < 87; i++) {
            var foreground = i % 4 === 0;
            state.flakes.push({
                x: Math.random() * state.width, y: Math.random() * state.height,
                radius: foreground ? 2.25 + Math.random() * 1.5 : 1.15 + Math.random() * .75,
                speed: foreground ? 66 + Math.random() * 42 : 22 + Math.random() * 35,
                bright: foreground, phase: Math.random() * 6.28
            });
        }
        this._noelSnowLayer = state;
        this.addChild(state.node, 7);
        drawSnow(state, 0);
        return result;
    };
    MainSceneLayer.prototype.update = function (dt) {
        var result = update.apply(this, arguments);
        if (this._noelSnowLayer) drawSnow(this._noelSnowLayer, Math.min(dt || 0, .075));
        return result;
    };
})();

(function () {
    if (typeof BattlePassDevView === "undefined") return;
    var view = BattlePassDevView.prototype;
    view.render = function(){
        if(this._root) this._root.removeFromParent();
        var root=cc.Node.create(),scale=Math.min((WINSIZE.width-52)/1120,(WINSIZE.height-44)/628);
        root.setScale(scale);
        root.setPosition(Math.round((WINSIZE.width-1120*scale)/2),Math.round((WINSIZE.height-628*scale)/2));
        this.addChild(root);
        this._root=root;

        var gold=[255,215,90],white=[255,245,225],muted=[210,185,155],cyan=[140,225,245];
        var data=this._data,level=data?data.level:0,xp=data?data.xp:0,xpPerLevel=data?data.season.xpPerLevel:290;
        var days=data?Math.max(0,Math.ceil((data.season.end-data.now)/86400000)):0;

        // Background with pre-rendered lacquer panels
        this.art(root,'background.png',0,0,1120,628);

        // Header Title & Authentic Red Seal Close Button
        this.text(root,'HÀNH TRÌNH NHẪN GIẢ',560,598,22,gold);
        this.btn(root,'close',null,1084,594,44,44,function(){this.removeFromParent();});

        // Top Tabs: Active Tab with Silver Cloud Scroll Wings
        this.btn(root,this._tab==='rewards'?'tab_active':'tab_inactive','PHẦN THƯỞNG',455,568,155,50,function(){this._tab='rewards';this.render();},{fontSize:15,color:this._tab==='rewards'?[255,245,220]:[200,180,150],stroke:[50,15,8]});
        this.btn(root,this._tab==='missions'?'tab_active':'tab_inactive','NHIỆM VỤ NGÀY',645,568,155,50,function(){this._tab='missions';this.render();},{fontSize:15,color:this._tab==='missions'?[255,245,220]:[200,180,150],stroke:[50,15,8]});

        // ==========================================
        // LEFT CONTAINER: Premium Pass & Info (x=166)
        // ==========================================
        var lx = 166;
        this.text(root,'GÓI CAO CẤP',lx,525,16,gold);
        this.text(root,'Mở khóa toàn bộ 30 cấp quà!',lx,502,11,muted);

        // Season artwork: Will of Fire legacy, separate from the navigation badge.
        this.art(root,'season_fire_legacy.png',lx-75,368,150,115);

        // Season & Level Info
        this.text(root,data && data.season ? data.season.subtitle + ': ' + data.season.name : 'BATTLE PASS',lx,340,13,gold);
        if (data && data.season) this.text(root,'CÒN '+days+' NGÀY  ·  '+data.season.levels+' CẤP',lx,318,11,muted);
        this.text(root,'CẤP HIỆN TẠI: '+level,lx,292,16,white);

        // Small EXP bar in left box
        var expRatio = level>=30?1:(xp%xpPerLevel)/xpPerLevel;
        this.rect(root,lx-95,266,190,10,[20,8,8],false);
        this.rect(root,lx-95,266,190*expRatio,10,[245,185,50],false);
        this.text(root,level>=30?'CẤP TỐI ĐA':(xp%xpPerLevel)+' / '+xpPerLevel+' EXP',lx,250,11,muted);

        // Left Action Buttons: Authentic Cyan Chakra & Gold Bezel Buttons
        this.btn(root,'blue','+500 EXP'+(data&&data.entitlements?' ('+data.entitlements.xp_uses+' lượt)':''),lx,208,145,46,function(){this.purchase('xp');},{fontSize:13,stroke:[10,45,80]});
        this.btn(root,'gold',data&&data.premium?'ĐÃ MỞ CAO CẤP':'Mở Gói Cao Cấp',lx,158,165,50,function(){this.purchase('premium');},{fontSize:15,stroke:[70,20,10]});
        this.text(root,'FULL CẤP 30: 8.700 EXP',lx,124,10,muted);

        // ==========================================
        // RIGHT CONTAINER: Rewards Track or Missions
        // ==========================================
        if(data){
            if(this._tab==='rewards') this.renderRewards(root,data);
            else this.renderMissions(root,data);
        } else {
            this.text(root,'Đang tải Battle Pass…',690,340,18,muted);
        }
    };
    view.renderRewards = function(root,d){
        var gold=[255,215,90],muted=[210,185,155],cyan=[140,225,245];
        var level=d.level,xp=d.xp,xpPerLevel=d.season.xpPerLevel||290;

        // Top Progress Header (Clean breathing room under tabs)
        this.text(root,'TIẾN ĐỘ: CẤP '+level+' / 30',376,532,15,gold,'left');
        this.text(root,(level>=30?'8.700 / 8.700':(xp%xpPerLevel)+' / '+xpPerLevel)+' EXP',1065,532,13,cyan,'right');

        // Top Progress Bar
        var barRatio = level>=30?1:Math.min(1, level/30);
        this.rect(root,376,508,689,12,[22,8,8],false);
        this.rect(root,376,508,689*barRatio,12,[245,185,55],false);

        // Timeline dots and Tier numbers (5 tiers per page: 0..4)
        var start = this._page * 5;
        for(var i=0; i<5; i++){
            var tier = start + i + 1;
            var cx = 450 + i * 133;
            var reached = tier <= level;
            // Node dot
            this.rect(root, cx-5, 480, 10, 10, reached ? [245,185,50] : [70,70,75], false);
            // Label
            this.text(root, 'CẤP '+tier, cx, 464, 12, reached ? [255,225,100] : [180,160,140]);

            // Slot Cards: Free (Row 1, y=388) & Premium (Row 2, y=270)
            this.rewardSlot(root, d, tier, 'free', cx, 388);
            this.rewardSlot(root, d, tier, 'premium', cx, 270);
        }

        // Track Row Labels on left
        this.text(root,'MIỄN PHÍ',395,388,12,cyan);
        this.text(root,'CAO CẤP',395,270,12,gold);

        // Bottom Action Bar (y=86)
        this.text(root,'Làm nhiệm vụ ngày để nhận EXP Battle Pass!',376,86,12,muted,'left');

        // Pagination: Authentic Game Arrow Sprites
        this.btn(root,'arrow_left',null,695,86,36,30,function(){this._page=Math.max(0,this._page-1);this.render();});
        this.text(root,'Trang '+(this._page+1)+' / 6',750,86,13,gold);
        this.btn(root,'arrow_right',null,805,86,36,30,function(){this._page=Math.min(5,this._page+1);this.render();});

        // Refresh & Claim All: Authentic Blue and Gold Action Buttons
        this.btn(root,'blue','Làm mới',890,86,105,42,function(){this.request('BattlePassInfo',[]);},{fontSize:14,stroke:[10,45,80]});
        this.btn(root,'gold','Nhận tất cả',1015,86,135,46,function(){this.request('BattlePassClaim',[1,'all']);},{fontSize:15,stroke:[70,20,10]});

        if(this._pending || this._message){
            this.text(root,this._pending?'Đang xử lý…':this._message,690,120,12,cyan);
        }
    };
    view.renderMissions = function(root,d){
        // Title & Header info
        this.text(root,'DANH SÁCH NHIỆM VỤ NGÀY',376,535,15,[255,215,90],'left');
        this.text(root,'Tổng cộng: +580 EXP mỗi ngày',1065,535,13,[140,225,245],'right');

        // Scrollable Mission List (ccui.ScrollView)
        var scroll_W = 735, scroll_H = 415;
        var scroll = ccui.ScrollView.create();
        scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scroll.setTouchEnabled(true);
        scroll.setBounceEnabled(true);
        if(scroll.setClippingType && ccui.Layout && ccui.Layout.CLIPPING_SCISSOR){
            scroll.setClippingType(ccui.Layout.CLIPPING_SCISSOR);
        }
        scroll.setSize(cc.size(scroll_W, scroll_H));
        scroll.setPosition(332, 110);
        root.addChild(scroll);

        var list = d.missions || [];
        var itemH = 58, itemGap = 8, itemStep = itemH + itemGap;
        var totalH = Math.max(scroll_H, list.length * itemStep + 6);
        scroll.setInnerContainerSize(cc.size(scroll_W, totalH));

        for(var i=0; i<list.length; i++){
            var m = list[i];
            var iy = totalH - (i + 1) * itemStep + 4;

            // Compact Mission Box
            var bgCol = m.completed ? [45, 20, 12] : [32, 12, 10];
            this.rect(scroll, 2, iy, scroll_W - 6, itemH, bgCol, true);

            // Mission Name & Description
            var nameCol = m.completed ? [255, 225, 100] : [255, 245, 225];
            this.text(scroll, m.name, 20, iy + 39, 15, nameCol, 'left');
            this.text(scroll, m.description, 20, iy + 18, 12, [200, 180, 155], 'left');

            // EXP Reward
            this.text(scroll, '+' + m.xp + ' EXP', 480, iy + 29, 14, [255, 215, 90]);

            // Progress (e.g. 2 / 3)
            var progCol = m.completed ? [140, 240, 160] : [140, 225, 245];
            this.text(scroll, m.progress + ' / ' + m.target, 575, iy + 29, 14, progCol);

            // Status Badge
            if(m.completed){
                this.rect(scroll, 638, iy + 14, 82, 30, [30, 80, 45], false);
                this.text(scroll, 'ĐÃ XONG', 679, iy + 29, 12, [180, 255, 200]);
            } else {
                this.rect(scroll, 638, iy + 14, 82, 30, [45, 25, 18], false);
                this.text(scroll, 'ĐANG LÀM', 679, iy + 29, 12, [225, 185, 140]);
            }
        }

        // Bottom Action Bar: Info + Refresh Button
        this.text(root,'Reset 00:00 hàng ngày (giờ VN)  ·  Cuộn để xem toàn bộ nhiệm vụ',376,86,12,[210,185,155],'left');
        this.btn(root,'blue','Làm mới',1010,86,115,42,function(){this.request('BattlePassInfo',[]);},{fontSize:14,stroke:[10,45,80]});
    };
})();

(function () {
    if (typeof FriendshipView === "undefined" || FriendshipView.prototype._referralPatched) return;

    var commands = ["ReferralStatus", "ReferralRedeem", "ReferralClaim"];
    var original = FriendshipView.prototype.initLayer;
    FriendshipView.prototype._referralPatched = true;
    FriendshipView.prototype.initLayer = function () {
        Config.friendship[2815] = {"id":2815,"name":"Đường Ray Noel","type":2,"heros":"815","hp":5000,"hp_inc":0,"atk":0,"atk_inc":0,"def":0,"def_inc":0,"mp":0,"mp_inc":0,"mp_def":0,"mp_def_inc":0,"cri":0,"cri_inc":0,"mp_cri":0,"mp_cri_inc":0};
        original.apply(this, arguments);
        var view = this;
        var state;
        var popup;
        var page = 0;
        var tab = 0;
        var pending = false;
        var dispatcher = EventDispatcher.shared();
        var frame = view._bg;
        var scroll = view.scrollView;
        var scrollSize = scroll.getContentSize();
        var scrollY = scroll.getPositionY();
        var footerHeight = 58;

        function setEntryVisible(visible) {
            entry.setVisible(visible && !popup);
            scroll.setSize(cc.size(scrollSize.width, scrollSize.height - (visible ? footerHeight : 0)));
            scroll.setPositionY(scrollY + (visible ? footerHeight : 0));
        }

        function button(parent, x, y, title, action, enabled, maxWidth) {
            var control = NumUnit.initButtonUI(UiRes.button_middle_up, UiRes.button_middle_down, action, view);
            control.setPosition(x, y);
            control.setEnabled(enabled !== false);
            parent.addChild(control);
            NumUnit.initLabelYellow(control.width / 2, control.height / 2, control, 21, title);
            control.setScale(Math.min(1, (maxWidth || 122) / control.width));
            return control;
        }

        function send(command, args) {
            if (pending) return;
            pending = true;
            Netty.shared().sendPackage(command, args);
        }

        function close() {
            if (!popup) return;
            popup.removeFromParent(true);
            popup = null;
            view.scrollView.setTouchEnabled(true);
            entry.setVisible(!!(state && state.enabled));
        }

        function draw() {
            if (popup) popup.removeFromParent(true);
            var panelWidth = Math.min(frame.width - 48, 716);
            var panelHeight = Math.min(frame.height - 48, 450);
            popup = new cc.Layer();
            popup.setPosition(frame.x - panelWidth / 2, frame.y - panelHeight / 2);
            var backdrop = NumUnit.initImage(panelWidth / 2, panelHeight / 2, FriendshipRes.tails_mainpanel, popup);
            backdrop.setScaleX(panelWidth / backdrop.width);
            backdrop.setScaleY(panelHeight / backdrop.height);
            view.addChild(popup, 10000);
            scroll.setTouchEnabled(false);
            entry.setVisible(false);

            var mid = panelWidth / 2;
            function label(y, text, size) {
                NumUnit.initLabelYellow(mid, y, popup, size || 19, text);
            }

            label(panelHeight - 25, "Mời bạn bè", 24);
            var tabStep = Math.min(150, (panelWidth - 54) / 3);
            var tabWidth = tabStep - 18;
            button(popup, mid - tabStep, panelHeight - 67, "Mã của bạn", function () { tab = 0; draw(); }, tab !== 0, tabWidth);
            button(popup, mid, panelHeight - 67, "Nhập mã", function () { tab = 1; draw(); }, tab !== 1, tabWidth);
            button(popup, mid + tabStep, panelHeight - 67, "Đóng", close, true, tabWidth);
            label(panelHeight - 105, "Cấp cao nhất trên 5 server: " + state.level + " · Cấp nhận quà: " + state.minimumLevel);

            function drawInvite(row, y, prefix) {
                NumUnit.initLabelYellow(mid - 88, y, popup, 17, prefix + " #" + row.accountId + " · Cấp " + row.level);
                if (row.received) {
                    NumUnit.initLabelYellow(mid + 135, y, popup, 17, "Đã nhận");
                } else {
                    button(popup, mid + 135, y, row.ordinal ? "Nhận quà" : "Chờ đủ cấp", function () {
                        send("ReferralClaim", [row.inviteeId]);
                    }, !!row.ordinal);
                }
            }

            if (tab === 1) {
                if (state.inviter) {
                    drawInvite(state.inviter, panelHeight - 161, "Người mời");
                } else if (!state.canEnterCode) {
                    label(panelHeight - 161, "Tài khoản phải tạo từ 17/11/2026 (giờ Việt Nam).", 18);
                } else {
                    var input = new cc.EditBox(cc.size(235, 42), new cc.Scale9Sprite());
                    input.setPosition(mid, panelHeight - 161);
                    input.setPlaceHolder("Nhập mã mời");
                    input.setMaxLength(6);
                    popup.addChild(input);
                    var confirming = false;
                    var selectedCode;
                    button(popup, mid, panelHeight - 221, "Xác nhận", function () {
                        var value = input.getString().trim().toUpperCase();
                        if (!/^[2-9A-HJ-NP-Z]{6}$/.test(value)) {
                            NumUnit.prompts("Mã mời gồm 6 ký tự.");
                            return;
                        }
                        if (!confirming || selectedCode !== value) {
                            confirming = true;
                            selectedCode = value;
                            NumUnit.prompts("Mỗi tài khoản chỉ nhập một mã. Bấm lại để lưu.");
                            return;
                        }
                        send("ReferralRedeem", [value]);
                    });
                }
                return;
            }

            label(panelHeight - 127, "Mã mời của bạn", 16);
            label(panelHeight - 153, state.code, 24);
            if (typeof jsb !== "undefined" && typeof jsb.copyToClipboard === "function") {
                button(popup, mid + 190, panelHeight - 148, "Sao chép", function () {
                    jsb.copyToClipboard(state.code);
                    NumUnit.prompts("Đã sao chép mã mời.");
                });
            }
            var perPage = Math.max(1, Math.floor((panelHeight - 264) / 52) + 1);
            var lastPage = Math.max(0, Math.ceil(state.invitees.length / perPage) - 1);
            page = Math.min(page, lastPage);
            if (!state.invitees.length) label(panelHeight - 204, "Chưa có người nhập mã của bạn.");
            state.invitees.slice(page * perPage, (page + 1) * perPage).forEach(function (row, index) {
                drawInvite(row, panelHeight - 201 - index * 52, "Bạn đã mời");
            });
            if (lastPage) {
                button(popup, mid - 135, 25, "Trang trước", function () { page--; draw(); }, page > 0);
                label(25, (page + 1) + "/" + (lastPage + 1), 16);
                button(popup, mid + 135, 25, "Trang sau", function () { page++; draw(); }, page < lastPage);
            }
        }

        var entry = button(view, frame.x, frame.y - frame.height / 2 + 42, "Mời bạn bè", function () {
            if (state && state.enabled) draw();
            send("ReferralStatus", []);
        });
        entry.setLocalZOrder(100);
        entry.setVisible(false);
        commands.forEach(function (command) {
            dispatcher.addListener(command, function (cmd, packet) {
                pending = false;
                if (packet.error) {
                    if (popup) NumUnit.prompts(packet.error.msg || "Không thể xử lý lượt mời.");
                    return;
                }
                state = packet.data;
                if (!state.enabled) close();
                setEntryVisible(!!state.enabled);
                if (state.enabled && popup) draw();
            }, view);
        });
        send("ReferralStatus", []);
    };
})();

(function () {
    if (typeof MainSceneLayer === "undefined" || !MainSceneLayer.prototype.initBg) return;
    var original = MainSceneLayer.prototype.initBg;
    function nightAt(ms) {
        var hour = new Date(ms + 7 * 3600000).getUTCHours();
        return hour >= 19 || hour < 6;
    }
    MainSceneLayer.prototype.initBg = function () {
        var makeImage = NumUnit.initImage;
        var mountain;
        NumUnit.initImage = function (x, y, spriteFrame) {
            var sprite = makeImage.apply(this, arguments);
            if (spriteFrame === resPlist.scene_mountain) mountain = sprite;
            return sprite;
        };
        var result;
        try {
            result = original.apply(this, arguments);
        } finally {
            NumUnit.initImage = makeImage;
        }
        if (this._noelNight && this._noelNight.getParent()) return result;
        var scene = this, lights = [], elapsed = 0, groundCanvas = null, groundLights = [];
        var terrain = [], scenery = [], stars = null, amount = -1;
        function tintNode(list, node, color) {
            if (!node || !node.setColor || !node.getColor || list.some(function (x) { return x.node === node; })) return;
            var saved = node.getColor();
            list.push({node:node, color:color, day:[saved.r, saved.g, saved.b]});
        }
        function recolor(list, blend) {
            for (var i = 0; i < list.length; i++) {
                var item = list[i], rgb = item.day.map(function (day, channel) {
                    return Math.round(day + (day * item.color[channel] / 255 - day) * blend);
                });
                item.node.setColor(cc.color(rgb[0], rgb[1], rgb[2]));
            }
        }
        tintNode(scenery, scene._scene_sky, [52,80,151]);
        tintNode(scenery, mountain, [91,119,181]);
        tintNode(terrain, scene.scene_land_1, [149,171,220]);
        tintNode(terrain, scene.scene_land_2, [149,171,220]);
        if (scene._scene_sky && cc.DrawNode && cc.DrawNode.create) {
            var skySize = scene._scene_sky.getContentSize();
            stars = cc.DrawNode.create();
            scene._scene_sky.addChild(stars, 2);
            for (var starIndex = 0; starIndex < 70; starIndex++) {
                var x = (starIndex * 177.61) % skySize.width;
                var y = skySize.height * (.47 + ((starIndex * 79.13) % 100) * .005);
                stars.drawDot(cc.p(x, y), starIndex % 7 === 0 ? 1.9 : 1.05, cc.color(214, 234, 255, 175));
            }
        }
        var ceiling = cc.Node.create();
        scene._noelNight = ceiling;
        // Scroll-view coordinates follow the original sảnh artwork and pan with it.
        var anchors = [
            [150,200,64,38],[230,370,72,35],[400,180,104,56],
            [480,410,77,43],[630,180,84,9],[700,460,91,55],
            [900,210,106,26],[1300,160,102,9],[1510,250,100,30],
            [1700,420,121,37],[1780,180,108,30],[1930,350,83,22],
            [2120,380,95,5],[2130,160,89,16],[2350,340,102,24]
        ];
        if (scene.scrollView && scene.scrollView.getInnerContainer) {
            var village = scene.scrollView.getInnerContainer();
            village.addChild(ceiling, 6);
            var landscape = village.getChildren();
            for (var child = 0; child < landscape.length; child++) {
                var node = landscape[child], depth = node.getLocalZOrder();
                if (depth === 4 || depth === 6) tintNode(terrain, node, depth === 6 ? [120,147,192] : [174,189,222]);
            }
            // These points match the gift groups painted into main_bg.
            var parcels = [[308,78],[337,78],[1055,97],[1433,88],[1885,77],[2243,84],[2273,84]];
            for (var giftIndex = 0; giftIndex < parcels.length; giftIndex++) {
                var parcel = parcels[giftIndex];
                for (var bulb = 0; bulb < 2; bulb++) {
                    var spark = cc.Sprite.create("res/lobby_noel/warm_light.png");
                    if (!spark) continue;
                    ceiling.addChild(spark);
                    lights.push({node:spark, village:village, x:parcel[0] + (bulb ? 6 : -6),
                        y:parcel[1] + bulb * 3, phase:giftIndex * 1.65 + bulb * 2.12});
                }
            }
            groundLights = [[78,372,1],[170,430,5],[262,461,3],[354,453,1],[446,457,5],[538,461,3],[630,431,1],[722,437,5],[814,452,3],[906,215,1],[998,204,5],[1090,191,3],[1182,175,1],[164,345,5],[256,377,3],[348,385,1],[440,372,5],[532,380,3],[624,363,1],[716,351,5],[808,369,3],[923,141,1],[1015,114,5],[1107,109,3],[156,98,0],[248,108,4],[340,117,2],[432,98,0],[524,109,4],[616,117,2],[708,98,0],[800,110,4],[892,116,2],[984,98,0],[1076,110,4],[1168,116,2],[279,36,3],[371,53,1],[463,52,5],[555,36,3],[647,53,1],[739,51,5],[831,36,3],[923,54,1],[1015,51,5],[1107,36,3],[26,394,1],[78,396,5],[130,440,3],[182,460,1],[234,470,5],[286,472,3],[338,478,1],[390,482,5],[442,482,3],[494,478,1],[546,466,5],[598,458,3],[650,458,1],[702,460,5],[754,462,3],[806,462,1],[858,458,5],[910,244,3],[962,234,1],[1014,224,5],[1066,204,3],[1118,194,1],[1170,202,5],[1222,204,3],[1372,177,4],[1464,215,2],[1556,361,0],[1648,366,4],[1740,401,2],[1832,399,0],[1924,357,4],[2016,348,2],[2108,282,0],[2200,279,4],[2292,304,2],[2384,428,0],[1366,100,4],[1458,122,2],[1573,289,0],[1665,294,4],[1757,317,2],[1849,319,0],[1941,276,4],[2033,261,2],[2125,207,0],[2217,204,4],[2309,219,2],[1381,98,0],[1473,99,4],[1565,115,2],[1657,98,0],[1749,99,4],[1841,115,2],[1933,97,0],[2025,100,4],[2117,115,2],[2209,97,0],[2301,101,4],[2393,115,2],[1596,43,1],[1688,52,5],[1872,44,1],[1964,52,5],[2148,45,1],[2240,51,5],[1261,200,0],[1313,200,4],[1365,206,2],[1417,218,0],[1469,230,4],[1521,358,2],[1573,380,0],[1625,390,4],[1677,406,2],[1729,414,0],[1781,418,4],[1833,414,2],[1885,400,0],[1937,386,4],[1989,370,2],[2041,354,0],[2093,304,4],[2145,300,2],[2197,312,0],[2249,314,4],[2301,316,2],[2353,428,0],[2405,454,4],[2457,470,2]];
            if (cc.DrawNode && cc.DrawNode.create) {
                groundCanvas = cc.DrawNode.create();
                ceiling.addChild(groundCanvas);
            }
            var openings = [
                [150,168,34,73],[124,193,23,43],[177,188,22,45],[480,376,40,56],
                [631,188,63,51],[696,446,48,71],[900,211,72,73],[1300,161,55,30],
                [1510,235,61,72],[1652,403,31,37],[1746,408,33,36],[1781,174,71,51],
                [1914,336,29,39],[1960,333,26,37],[2118,375,39,51],[2130,161,62,31],[2350,330,66,53]
            ];
            for (var windowIndex = 0; windowIndex < openings.length; windowIndex++) {
                var windowLight = openings[windowIndex];
                for (var kind = 0; kind < (windowIndex % 3 === 0 ? 2 : 1); kind++) {
                    var glow = cc.Sprite.create("res/lobby_noel/building-glow.png");
                    if (!glow) continue;
                    ceiling.addChild(glow);
                    lights.push({node:glow, x:windowLight[0],
                        y:windowLight[1] - kind * windowLight[3] * .51,
                        sx:windowLight[2] * (kind ? 1.65 : 1.32) / 64,
                        sy:windowLight[3] * (kind ? .33 : 1.25) / 64,
                        strength:kind ? 64 : 110, phase:windowIndex * .59});
                }
            }
            for (var row = 0; row < anchors.length; row++) {
                var anchor = anchors[row];
                for (var i = 0; i < 5; i++) {
                    var node = cc.Sprite.create("res/lobby_noel/warm_light.png");
                    if (!node) continue;
                    ceiling.addChild(node);
                    lights.push({node:node, village:village, x:anchor[0] + (i - 2) * anchor[2] / 4,
                        y:anchor[1] + anchor[3] + Math.abs(i-2) * 5, phase:row * 1.12 + i * 1.7});
                }
            }
        }
        for (var i = 0; i < lights.length; i++) {
            var light = lights[i];
            light.node.setPosition(light.x, light.y);
            if (light.sx) {
                light.node.setScaleX(light.sx);
                light.node.setScaleY(light.sy);
            } else light.node.setScale(.59);
        }
        function refresh(dt) {
            if (!ceiling.getParent()) return;
            var target = nightAt(Date.now()) ? 1 : 0;
            var next = amount < 0 ? target :
                amount + Math.max(-dt * .45, Math.min(dt * .45, target - amount));
            if (next !== amount) {
                amount = next;
                recolor(scenery, amount);
                recolor(terrain, amount);
            }
            if (stars) stars.setVisible(amount > .6);
            ceiling.setVisible(amount > .14);
            if (amount <= .14) return;
            elapsed += Math.min(dt, .12);
            if (groundCanvas && scene.scene_land_1 && scene.scene_land_2) {
                groundCanvas.clear();
                var palette = [[255,218,163],[246,148,181],[133,221,251],[194,169,240],[154,232,187],[255,181,124]];
                for (var lampIndex = 0; lampIndex < groundLights.length; lampIndex++) {
                    var lamp = groundLights[lampIndex], x = lamp[0], y = lamp[1];
                    var pulse = .5 + .5 * Math.sin(elapsed * .87 + lampIndex * 1.61);
                    var glow = (.12 + .88 * pulse * pulse) * amount;
                    var rgb = palette[lamp[2]], point = cc.p(x, y);
                    groundCanvas.drawDot(point, 8, cc.color(rgb[0], rgb[1], rgb[2], Math.round(70 * glow)));
                    groundCanvas.drawDot(point, 4.7, cc.color(rgb[0], rgb[1], rgb[2], Math.round(165 * glow)));
                    groundCanvas.drawDot(point, 2.2, cc.color(255, 249, 232, Math.round(240 * glow)));
                }
            }
            for (var i = 0; i < lights.length; i++) {
                var light = lights[i];
                var pulse = .5 + .5 * Math.sin(elapsed * .79 + light.phase);
                var peak = light.strength || 190;
                light.node.setOpacity(Math.round(peak * (.7 + .3 * pulse) * amount));
            }
        }
        refresh(0);
        scene.schedule(refresh, 1 / 20);
        return result;
    };
})();

(function () {
    if (typeof MainSceneLayer === "undefined") return;
    MainSceneLayer.prototype.initPlayer = function() {
        var _this = this;

        var ww = WINSIZE.width - 175 - 140; // 减去左右两边
        var gold_floor = new cc.MenuItemImage(resPlist.up_frame, resPlist.up_frame, this.buyGold, this);
        gold_floor.setPosition(175 + ww / 2, WINSIZE.height - 35);

        var stone_floor = new cc.MenuItemImage(resPlist.up_frame, resPlist.up_frame, this.buyStone, this);
        stone_floor.setPosition(175 + ww / 6 * 5, gold_floor.y);

        var sp_floor = this._sp_floor = NumUnit.initImage(175 + ww / 6, gold_floor.y, resPlist.up_frame, this, tagMain.DROP_MENU);

        var icon_gold = NumUnit.initImage(25, gold_floor.height / 2, UiRes.icon_gold, gold_floor);
        var icon_sp = NumUnit.initImage(25, sp_floor.height / 2, UiRes.icon_food, sp_floor);
        var icon_stone = NumUnit.initImage(25, stone_floor.height / 2, UiRes.icon_money, stone_floor);
        icon_gold.scale = icon_sp.scale = icon_stone.scale = 0.8;

        var btn_gold = new cc.MenuItemImage(resPlist.icon_add, resPlist.icon_add, this.buyGold, this);
        btn_gold.setPosition(gold_floor.x + gold_floor.width / 2 - 25, gold_floor.y);

        var btn_sp = new cc.MenuItemImage(resPlist.icon_add, resPlist.icon_add, this.buySp, this);
        btn_sp.setPosition(sp_floor.x + sp_floor.width / 2 - 25, sp_floor.y);

        var btn_stone = new cc.MenuItemImage(resPlist.icon_add, resPlist.icon_add, this.buyStone, this);
        btn_stone.setPosition(stone_floor.x + stone_floor.width / 2 - 25, stone_floor.y);

        var menu_top = cc.Menu.create(gold_floor, stone_floor, btn_gold, btn_sp, btn_stone);
        menu_top.setPosition(0, 0);
        this.addChild(menu_top, tagMain.DROP_MENU + 1);

        this._old_gold = gamePlayer.gold;
        this._old_stone = gamePlayer.stone;
        this.txt_gold = NumUnit.initLabelBMF(gold_floor.width / 2, gold_floor.height / 2, gold_floor, 32, NumUnit.formatNum(gamePlayer.gold), font.font_white_fnt);
        this.txt_stone = NumUnit.initLabelBMF(stone_floor.width / 2, stone_floor.height / 2, stone_floor, 32, NumUnit.formatNum(gamePlayer.stone), font.font_white_fnt);
        this.txt_sp = [];
        this.txt_sp[0] = NumUnit.initLabelBMF(sp_floor.width / 2, sp_floor.height / 2, sp_floor, 32, gamePlayer.sp, font.font_white_fnt, 1, 0.5);
        this.txt_sp[1] = NumUnit.initLabelBMF(sp_floor.width / 2, sp_floor.height / 2, sp_floor, 32, "/" + Config.level[gamePlayer.team_lv].init_sp, font.font_white_fnt, 0, 0.5);
        if (gamePlayer.sp > Config.level[gamePlayer.team_lv].init_sp)
        {
            this.txt_sp[0].color = gameColor.sky;
        }

        // SP显示
        this.spBg = NumUnit.initScale9Sprite(WINSIZE.width / 2, WINSIZE.height - 80, 330, 180, this, 4, tagMain.DROP_MENU, 0.5, 1);
        this.spBg.visible = false;
        this.spBgNode = cc.Node.create();
        this.spBgNode.anchorX = 0.5;
        this.spBgNode.anchorY = 1.0;
        this.spBgNode.setContentSize(330, 180);
        this.spBgNode.setPosition(this.spBg.x, this.spBg.y);
        this.addChild(this.spBgNode, tagMain.DROP_MENU + 1);
        this.spBgNode.visible = false;

        this.txt_time_now = NumUnit.initLabel(20, 150, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.timenow + "00:00:00", null, null, 0, 0, 0);
        this.txt_sp_buy_times = NumUnit.initLabel(20, 120, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.spbuytimes + this._sp_buy_times + "/" + (gamePlayer.vip_lv + 1), null, null, 0, 0, 0);
        this.txt_sp_max = NumUnit.initLabel(20, 90, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.spismax, null, null, 0, 0, 0);
        this.txt_sp_time = NumUnit.initLabel(20, 90, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.sptime + "00:00:00", null, null, 0, 0, 0);
        this.txt_time_all = NumUnit.initLabel(20, 60, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.sptimeall + "00:00:00", null, null, 0, 0, 0);
        this.txt_sp_gap = NumUnit.initLabel(20, 30, this.spBgNode, Cache.languageConfig.MainScene_spSize, LANSTR.spgap, null, null, 0, 0, 0);
        this.txt_sp_time.visible = false;
        this.txt_time_all.visible = false;
        this.txt_sp_gap.visible = false;

        var onTouch = cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE,
            swallowTouches: true,
            onTouchBegan: function(touch, event) {
                var target = event.getCurrentTarget();

                var location = target.convertToNodeSpace(touch.getLocation());
                var rect = cc.rect(0, 0, 160, 50);
                if (cc.rectContainsPoint(rect, location))
                {
                    _this.spBg.visible = true;
                    _this.spBgNode.visible = true;
                    return true;
                }
                return false;
            },
            onTouchEnded: function(touch, event) {
                _this.spBg.visible = false;
                _this.spBgNode.visible = false;
            }
        });
        cc.eventManager.addListener(onTouch, this._sp_floor);



        // 玩家头像
        this._player_icon = gamePlayer.icon;
        var icon = gamePlayer.getIcon();
        var frame = gamePlayer.getFrame();
        var img_player = NumUnit.initImage(55, WINSIZE.height - 60, icon, this, tagMain.PLAYER_ICON - 1);
        img_player.scale = 0.8;
        animateHaku19190(img_player,true);
        var icon_team = new cc.MenuItemImage(frame, frame, this.showPlayer, this);
        icon_team.setPosition(img_player.x, img_player.y);
        bindBaryonMenu306(icon_team);
        if (cc.ss1FollowMenu) try { cc.ss1FollowMenu(icon_team); } catch (error) { cc.log("[SS1] " + error); }
        if (this.animateNoelAvatarFrame) this.animateNoelAvatarFrame(icon_team, true);
        icon_team.scale = 0.8;

        var vipImage = gamePlayer.vip_lv > 15 ? resPlist.head_vip2 : resPlist.head_vip;
        var vipLv = gamePlayer.vip_lv > 15 ? gamePlayer.vip_lv - 15 : gamePlayer.vip_lv;
        var vip_floor = this.txt_vip_floor = NumUnit.initImage(img_player.x + 45, img_player.y + 45, resPlist.head_vip_floor, this, tagMain.LANTERN_FLOOR, 0, 1);
        var vip_text = NumUnit.initImage(vip_floor.width / 2, vip_floor.height / 2+1, vipImage, vip_floor);
        this.txt_vip = NumUnit.initLabel(58, vip_floor.height / 2, vip_floor, 20, vipLv);
        if (gamePlayer.vip_lv <= 0)
            this.txt_vip_floor.visible = false;
        var lv_floor = NumUnit.initImage(img_player.x + 45, img_player.y - 27, UiRes.team_level, this, tagMain.LANTERN_FLOOR);
        this.txt_lv = NumUnit.initLabel(lv_floor.width / 2, lv_floor.height / 2, lv_floor, 20, gamePlayer.team_lv);
        var name_floor = NumUnit.initImage(img_player.x, img_player.y - 60, UiRes.team_name_frame, this, tagMain.PLAYER_ICON - 1);
        this.txt_name = NumUnit.initLabel(name_floor.width / 2, name_floor.height / 2, name_floor, 20, gamePlayer.team_name);
        if (gamePlayer.team_name == null || gamePlayer.team_name == "")
        {
            this.txt_name.setString(LANSTR.nonameteam);
        }

        EventDispatcher.shared().addListener(EventConst.updatePlayTeamName, function(cmd, data) {
            _this.txt_name.setString(gamePlayer.team_name);
            if (gamePlayer.team_name == null || gamePlayer.team_name == "")
            {
                _this.txt_name.setString(LANSTR.nonameteam);
            }
        }, Delgate.delgate_MainScene);

        // 充值
        var shortcutEffects = new cc.Node();
        this.addChild(shortcutEffects, tagMain.PLAYER_ICON - 1);
        var btn_shop = new cc.MenuItemImage(resPlist.icon_pay, resPlist.icon_pay, this.buyStone, this);
        btn_shop.setPosition(230, WINSIZE.height - 115);
        btn_shop.setScale(0.8);

        // 充值特效
        this._effect_recharge = NumUnit.onEffectforever(shortcutEffects, btn_shop.x, btn_shop.y, "skeleton_main_recharge", "texture_main_recharge", "effect_main_recharge");
        this._effect_recharge.setLocalZOrder(tagMain.PLAYER_ICON - 1);
        this._effect_recharge.setScale(0.8);

        // 签到
        var btn_sign_in = new cc.MenuItemImage(resPlist.icon_sign_in, resPlist.icon_sign_in, this.goSignIn, this);
        btn_sign_in.setPosition(btn_shop.x + 105, btn_shop.y);
        btn_sign_in.setScale(0.8);

        // 活动
        var btn_active = new cc.MenuItemImage(resPlist.icon_activity, resPlist.icon_activity, this.goActivity, this);
        btn_active.setPosition(btn_sign_in.x + 105, btn_sign_in.y);
        btn_active.setScale(0.8);
        this.updateActivityGet();

        // 活动特效
        this._effect_activity = NumUnit.onEffectforever(shortcutEffects, btn_active.x, btn_active.y, "skeleton_main_recharge", "texture_main_recharge", "effect_main_recharge");
        this._effect_activity.setLocalZOrder(tagMain.PLAYER_ICON - 1);
        this._effect_activity.setScale(0.8);

        // 首充礼包
        this.btn_gift = new cc.MenuItemImage(resPlist.icon_libao, resPlist.icon_libao, this.openOnlineNoelGift, this);
        this.btn_gift.setPosition(btn_active.x + 105, btn_active.y);
        this.btn_gift.setScale(0.8);
        this.btn_gift.setVisible(true);

        // 升级礼包
        this.btn_lvup = new cc.MenuItemImage(resPlist.icon_lvup, resPlist.icon_lvup, this.goLvUp, this);
        this.btn_lvup.setPosition(this.btn_gift.x + 105, this.btn_gift.y + 1);
        this.btn_lvup.setScale(0.8);
        this.btn_lvup.visible = false;

        var shortcuts = cc.Menu.create(btn_shop, btn_sign_in, btn_active, this.btn_gift, this.btn_lvup);
        shortcuts.setPosition(0, 0);
        this._noelActivityRowY = btn_shop.y;
        this._noelActivityRowX = btn_shop.x + 7 * (btn_sign_in.x - btn_shop.x);
        this.addChild(shortcuts, tagMain.PLAYER_ICON);

        var shortcutMarks = new cc.Node();
        this.addChild(shortcutMarks, tagMain.PLAYER_ICON);

        var toggleShortcuts = new cc.MenuItemSprite(
            cc.Sprite.create("res/lobby_noel/activity-flake-0.png"),
            cc.Sprite.create("res/lobby_noel/activity-flake-1.png"), function() {
            var expanded = !shortcuts.isVisible();
            this._shortcutsExpanded = expanded;
            shortcuts.setVisible(expanded);
            if (this._noelActivityMenu) this._noelActivityMenu.setVisible(expanded);
            if (this.zhuangPanMenu) this.zhuangPanMenu.setVisible(expanded);
            shortcutEffects.setVisible(expanded);
            shortcutMarks.setVisible(expanded);
            toggleShortcuts.setOpacity(expanded ? 235 : 170);
        }, this);
        toggleShortcuts.setOpacity(235);
        toggleShortcuts.setScale(.75);
        toggleShortcuts.setPosition(btn_shop.x - 61, btn_shop.y);
        this._shortcutsExpanded = true;

        var menu_player = cc.Menu.create(icon_team, toggleShortcuts);
        menu_player.setPosition(0, 0);
        this.addChild(menu_player, tagMain.PLAYER_ICON);

        // 活动红点
        this.mark_active = NumUnit.initImage(btn_active.x + btn_active.width / 2 - 15, btn_active.y + btn_active.height / 2 - 15, UiRes.icon_red, shortcutMarks, tagMain.PLAYER_ICON);
        this.mark_active.setVisible(false);
        EventDispatcher.shared().addListener(EventConst.redMarkActivity, function() {
            _this.updateActivityGet();
        }, Delgate.delgate_MainScene);

        // 聊天
        this.btn_chat = new cc.MenuItemImage(ChatRes.chat_up, ChatRes.chat_down, this.openChatView, this);
        this.btn_chat.setPosition(this.btn_chat.width / 2, WINSIZE.height / 2);
        this.menu_chat = cc.Menu.create(this.btn_chat);
        this.menu_chat.setPosition(0, 0);
        this.addChild(this.menu_chat, tagMain.LANTERN_FLOOR);

        this.mark_chat = NumUnit.initImage(this.btn_chat.width - 15, this.btn_chat.height - 15, UiRes.icon_red, null);
        this.btn_chat.addChild(this.mark_chat, 3);
        this.mark_chat.setVisible(false);

        // 等级礼包更新
        EventDispatcher.shared().addListener(EventConst.TeamLvUp, function() {
            _this.updateLvReward();
        }, Delgate.delgate_MainScene);

        // 签到红点标记
        EventDispatcher.shared().addListener(SVRCMD.SignInInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(Delgate.delgate_MainScene, SVRCMD.SignInInfo);
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }
            var date = new Date(Cache.getServerTime());
            var hasDays = data.data["days"];

            var isSignIn = false;
            for (var i in hasDays)
            {
                if (hasDays[i].day == date.getDate())
                {
                    isSignIn = true;
                    break;
                }
            }

            if (!isSignIn)
            {
                _this.mark_sign_in = NumUnit.initImage(btn_sign_in.x + btn_sign_in.width / 2 - 15, btn_sign_in.y + btn_sign_in.height / 2 - 15, UiRes.icon_red, _this, tagMain.PLAYER_ICON);

                EventDispatcher.shared().addListener(SVRCMD.SignIn, function(cmd, data) {
                    var errorcode = pkgReader.getPkgError(data);
                    if (errorcode)
                    {
                        return;
                    }

                    EventDispatcher.shared().removeListenerByDelgate(Delgate.delgate_MainScene, SVRCMD.SignIn);
                    _this.mark_sign_in.removeFromParent();
                    _this.mark_sign_in = null;
                }, Delgate.delgate_MainScene);
            }

            Netty.shared().sendPackage(SVRCMD.GetLvRewardInfo, []);
        }, Delgate.delgate_MainScene);

        // 获取等级礼包领取情况
        EventDispatcher.shared().addListener(SVRCMD.GetLvRewardInfo, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.GetLvRewardInfo);
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }

            if (data.data)
                _this._gots = data.data;
            else
                _this._gots = [];
            _this.eventLvReward();

            Netty.shared().sendPackage(SVRCMD.MessageInfo, []);
        }, this);

        // 邮箱红点标记
        EventDispatcher.shared().addListener(SVRCMD.MessageInfo, function(cmd, data) {
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }

            // 更新购买体力次数
            Netty.shared().sendPackage(SVRCMD.DailyGet, ["PLAYER_GOODS2_COUNT_ID_1001"]);

            var messages = data.data["messages"];
            for (var id in messages)
            {
                var mail = new Mail(messages[id]);
                if (mail.has_read == Mail.READ_NONE)
                {
                    _this.mark_mail.setVisible(true);
                    //                    _this.mail_area.loadTextures("mainbg_mail_busy.png", "mainbg_mail_busy.png", "", ccui.Widget.PLIST_TEXTURE);
                    return;
                }
            }
            _this.mark_mail.setVisible(false);
            //            _this.mail_area.loadTextures("mainbg_mail.png", "mainbg_mail.png", "", ccui.Widget.PLIST_TEXTURE);
        }, Delgate.delgate_MainScene);

        // 聊天红点标记
        EventDispatcher.shared().addListener(SVRCMD.Chat, function(cmd, data) {
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }
            if (data.data && data.data.chat)
            {
                var chat = data.data.chat;
                if (chat.player_id != gamePlayer.id)
                {
                    if (chat.send_to == 0 || chat.send_to == -1 || chat.send_to == gamePlayer.id)
                    {
                        if (!_this.isOpenChat)
                        {
                            _this.mark_chat.setVisible(true);
                        }
                    }
                }
            }
        }, Delgate.delgate_MainScene);

        EventDispatcher.shared().addListener(EventConst.updatePrivateMark, function(cmd, data) {
            _this.mark_chat.setVisible(data[0]);
        }, Delgate.delgate_MainScene);

        // 初始请求是否有新私聊消息(有加红点)
        EventDispatcher.shared().addListener(SVRCMD.ChatMessage, function(cmd, data) {
            EventDispatcher.shared().removeListenerByDelgate(this, SVRCMD.ChatMessage);
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }
            var rawChats = (data.data && data.data.chats) ? data.data.chats : [];
            var unreadChats = [];
            for (var i = 0; i < rawChats.length; i++) {
                var c = rawChats[i];
                if (c && c.send_to == gamePlayer.id && c.player_id != gamePlayer.id) {
                    unreadChats.push(c);
                }
            }
            if (unreadChats.length > 0)
            {
                if (gameArmy.private_chat_create_time < unreadChats[0].create_time)
                    this.mark_chat.setVisible(true);
            }
        }, this);
        Netty.shared().sendPackage(SVRCMD.ChatMessage, [ChatConst.TYPE_PRIVATE]);

        // 更新购买体力次数
        EventDispatcher.shared().addListener(SVRCMD.DailyGet, function(cmd, data) {
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }
            if (data.data.key != "PLAYER_GOODS2_COUNT_ID_1001") return;

            _this._sp_buy_times = data.data["value"];

        }, Delgate.delgate_MainScene);

        Netty.shared().sendPackage(SVRCMD.SignInInfo, []);


        // 侦听人物信息
        EventDispatcher.shared().addListener(SVRCMD.PlayerAttr, function(cmd, data) {
            var errorcode = pkgReader.getPkgError(data);
            if (errorcode)
            {
                return;
            }

            if (_this._old_gold != gamePlayer.gold)
            {
                _this.txt_gold.setString(NumUnit.formatNum(gamePlayer.gold));
                var scale1 = cc.ScaleTo.create(0.25, 1.4);
                var ease1 = cc.EaseOut.create(scale1, 2);
                var scale2 = cc.ScaleTo.create(0.2, 1);
                _this.txt_gold.runAction(cc.Sequence.create(ease1, scale2));
            }
            if (_this._old_stone != gamePlayer.stone)
            {
                _this.txt_stone.setString(NumUnit.formatNum(gamePlayer.stone));
                var scale3 = cc.ScaleTo.create(0.25, 1.4);
                var ease2 = cc.EaseOut.create(scale3, 2);
                var scale4 = cc.ScaleTo.create(0.2, 1);
                _this.txt_stone.runAction(cc.Sequence.create(ease2, scale4));
            }
            _this._old_gold = gamePlayer.gold;
            _this._old_stone = gamePlayer.stone;

            _this.txt_lv.setString(gamePlayer.team_lv);
            _this.txt_name.setString(gamePlayer.team_name);
            _this.txt_vip.setString(gamePlayer.vip_lv);
            if (gamePlayer.vip_lv > 0)
                _this.txt_vip_floor.visible = true;
            if (gamePlayer.team_name == null || gamePlayer.team_name == "")
            {
                _this.txt_name.setString(LANSTR.nonameteam);
            }
            _this.txt_sp[0].setString(gamePlayer.sp);
            _this.txt_sp[1].setString("/" + Config.level[gamePlayer.team_lv].init_sp);
            if (gamePlayer.sp > Config.level[gamePlayer.team_lv].init_sp)
            {
                _this.txt_sp[0].color = gameColor.sky;
            } else
            {
                _this.txt_sp[0].color = cc.color.WHITE;
            }

            // 判断显示更新计时
            if (gamePlayer.sp < Config.level[gamePlayer.team_lv].init_sp)
            {
                _this.spBg.height = 180;
                _this.txt_sp_max.visible = false;
                _this.txt_sp_time.visible = true;
                _this.txt_time_all.visible = true;
                _this.txt_sp_gap.visible = true;
                _this._sp_waiting = false;
            } else
            {
                _this.spBg.height = 130;
                _this.txt_sp_max.visible = true;
                _this.txt_sp_time.visible = false;
                _this.txt_time_all.visible = false;
                _this.txt_sp_gap.visible = false;
                _this._sp_waiting = true;
            }

            if (_this._player_icon == gamePlayer.icon)
                return;
            _this._player_icon = gamePlayer.icon;
            var icon = gamePlayer.getIcon(null, true);
            var frame = gamePlayer.getFrame();
            img_player.setSpriteFrame(icon);
            var f1 = new cc.Sprite(frame);
            var f2 = new cc.Sprite(frame);
            icon_team.setNormalImage(f1);
            icon_team.setSelectedImage(f2);
            icon_team.stopAllActions();
            icon_team.scale = 0.8;
            
        }, Delgate.delgate_MainScene);

        // sp时时更新（显示当前时间）
        this.schedule(this.timeSpRunning, 1.0);
        this.checkPlayerHead();
    };
    var updateShortcuts = MainSceneLayer.prototype.updateZhuanPanPos;
    MainSceneLayer.prototype.updateZhuanPanPos = function () {
        var result = updateShortcuts.apply(this, arguments);
        if (this.zhuangPanMenu) this.zhuangPanMenu.setVisible(this._shortcutsExpanded !== false);
        return result;
    };
})();

(function () {
    if (typeof MapMainLayer === "undefined") return;
    if (typeof FightEmbattleView === "undefined") return;
    // Phòng Tập: chọn đối thủ (cọc gỗ / tướng địch / Boss LSV) trước khi xếp đội.
    var BOSS_TIERS = [70, 90, 110, 130, 150, 170, 190, 210, 230];
    var DAY_NAMES = ["Hôm nay", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
    var MODE_NAMES = {dummy: "Cọc gỗ", hero: "Tướng địch", boss: "Boss LSV"};
    var enemy = {mode: "dummy", heroes: [], bossLv: 0, bossType: 0, weekday: 0, last: null};

    function defaultBossLv() {
        var lv = BOSS_TIERS[0], team = Number(gamePlayer.team_lv) || 0;
        BOSS_TIERS.forEach(function (tier) { if (team >= tier) lv = tier; });
        return lv;
    }
    function formatDamage(value) {
        return String(Math.floor(value || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    function enemyOptions() {
        if (enemy.mode === "hero") return {mode: "hero", heroes: enemy.heroes.slice()};
        if (enemy.mode === "boss") {
            var boss = {lv: enemy.bossLv || defaultBossLv(), type: enemy.bossType};
            if (enemy.weekday) boss.weekday = enemy.weekday;
            return {mode: "boss", boss: boss};
        }
        return {mode: "dummy"};
    }
    function playableHeroIds() {
        var ids = [];
        for (var key in Config.hero) {
            var config = Config.hero[key];
            if (config && Number(config.sum_soul) > 0) ids.push(Number(config.id || key));
        }
        ids.sort(function (a, b) { return a - b; });
        return ids;
    }
    function heroName(id) {
        var config = Config.hero[id];
        var name = config && config.name ? String(config.name) : String(id);
        return name.length > 11 ? name.slice(0, 10) + "…" : name;
    }
    function frameOf(name) { return cc.spriteFrameCache.getSpriteFrame(name); }
    function heroQuality(id) {
        var owned = gamePlayer.findHeroById ? gamePlayer.findHeroById(id) : null;
        var quality = owned && owned.quality ? owned.quality : 1;
        return typeof quality === "object" ? quality.quality || 1 : quality;
    }
    // Ô tướng: ảnh đầu + khung phẩm của game, bấm được cả trong ScrollView.
    function heroTile(parent, x, y, id, size, picked, onTap) {
        var tile = new ccui.Layout();
        tile.setContentSize(cc.size(size, size + 18));
        tile.setAnchorPoint(cc.p(.5, .5));
        tile.setPosition(x, y);
        var quality = heroQuality(id), icon = Hero.getIconByHeroIdNQuality(id, quality);
        var face = icon && frameOf("head_" + icon + ".jpg");
        var ring = frameOf("head_quality_" + quality + ".png") || frameOf("head_quality_1.png");
        if (face) {
            var head = new cc.Sprite(face);
            head.setScale((size - 8) / head.width);
            head.setPosition(size / 2, size / 2 + 18);
            tile.addChild(head);
        } else {
            NumUnit.initLabelYellow(size / 2, size / 2 + 18, tile, 20, heroName(id).slice(0, 2));
        }
        if (ring) {
            var border = new cc.Sprite(ring);
            border.setScale(size / border.width);
            border.setPosition(size / 2, size / 2 + 18);
            tile.addChild(border);
        }
        if (picked) {
            var mark = NumUnit.initImage(size - 8, size + 6, MapRes.icon_choosed, tile);
            if (mark) mark.setScale(.7);
            else if (face) head.setColor(cc.color(255, 190, 120));
        }
        var name = NumUnit.initLabel(size / 2, 7, tile, 13, heroName(id), picked ? cc.color.YELLOW : cc.color.WHITE);
        if (name && name.width > size + 8) name.setScaleX((size + 8) / name.width);
        if (onTap) {
            tile.setTouchEnabled(true);
            tile.addTouchEventListener(function (sender, type) {
                if (type === ccui.Widget.TOUCH_ENDED) onTap(id);
            }, tile);
        }
        parent.addChild(tile);
        return tile;
    }

    var Base = typeof BaseLayer !== "undefined" ? BaseLayer : cc.Layer;
    var TrainingPicker = Base.extend({
        ctor: function (map) {
            this._super();
            this._map = map;
            if (Base === cc.Layer) {
                cc.eventManager.addListener(cc.EventListener.create({event: cc.EventListener.TOUCH_ONE_BY_ONE,
                    swallowTouches: true, onTouchBegan: function () { return true; }}), this);
            }
            if (!enemy.bossLv) enemy.bossLv = defaultBossLv();
            // Thấp hơn và dời xuống dưới để không bị thanh tài nguyên phía trên che.
            var panelH = Math.min(450, WINSIZE.height - 190);
            var bg = this._bg = NumUnit.initScale9Sprite(WINSIZE.width / 2, WINSIZE.height / 2 - 45,
                Math.min(820, WINSIZE.width - 20), panelH, this, 2);
            NumUnit.initBtnClose(bg.x + bg.width / 2 - 10, bg.y + bg.height / 2 - 10, this, this.closePicker);
            var titleFloor = NumUnit.initImage(bg.width / 2, bg.height - 30, UiRes.text_di_red, bg);
            var left = NumUnit.initImage(titleFloor.x - 220, titleFloor.y, UiRes.explain_zs, bg, 1);
            var right = NumUnit.initImage(titleFloor.x + 220, titleFloor.y, UiRes.explain_zs, bg, 1);
            if (right) right.scaleX = -1;
            NumUnit.initLabel(titleFloor.width / 2, titleFloor.height / 2, titleFloor, 30, "Phòng Tập", cc.color.YELLOW);

            this._tabMenu = cc.Menu.create();
            this._tabMenu.setPosition(0, 0);
            bg.addChild(this._tabMenu, 5);
            var go = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, this.startEmbattle, this);
            go.setPosition(bg.width / 2, 42);
            NumUnit.initLabelYellow(go.width / 2, go.height / 2, go, 26, "Xếp đội");
            var goMenu = cc.Menu.create(go);
            goMenu.setPosition(0, 0);
            bg.addChild(goMenu, 5);
            this._area = NumUnit.initScale9Sprite(bg.width / 2, (bg.height - 128 + 78) / 2, bg.width - 44, bg.height - 128 - 78, bg, 1);
            this._content = new cc.Node();
            bg.addChild(this._content, 4);
            this.render();
        },
        later: function (fn) {
            var self = this;
            this.scheduleOnce(function () { fn.call(self); }, 0);
        },
        closePicker: function () {
            this._map._trainingPicker = null;
            if (this.onClose && Base !== cc.Layer) this.onClose();
            else this.removeFromParent(true);
        },
        startEmbattle: function () {
            if (enemy.mode === "hero" && !enemy.heroes.length) return NumUnit.prompts("Chọn ít nhất 1 tướng địch.");
            this.later(function () {
                var map = this._map;
                this.closePicker();
                map.addChild(new TrainingEmbattle(50018, 1), 90);
            });
        },
        renderTabs: function () {
            var self = this, bg = this._bg;
            this._tabMenu.removeAllChildren(true);
            ["dummy", "hero", "boss"].forEach(function (mode, index) {
                var on = enemy.mode === mode;
                var tab = new cc.MenuItemImage(on ? UiRes.button_yellow_up : UiRes.button_small_up,
                    on ? UiRes.button_yellow_down : UiRes.button_small_down, function () {
                        if (enemy.mode === mode) return;
                        enemy.mode = mode;
                        self.later(self.render);
                    }, self);
                tab.setPosition(bg.width / 2 + (index - 1) * 180, bg.height - 88);
                NumUnit.initLabelYellow(tab.width / 2, tab.height / 2, tab, 22, MODE_NAMES[mode]);
                self._tabMenu.addChild(tab);
            });
        },
        render: function () {
            var scroll = this._heroScroll, keepY = scroll ? scroll.getInnerContainer().getPositionY() : null;
            this.renderTabs();
            this._content.removeAllChildren(true);
            this._heroScroll = null;
            var area = this._area, bg = this._bg;
            var box = {cx: bg.width / 2, top: area.y + area.height / 2, bottom: area.y - area.height / 2, width: area.width};
            if (enemy.last) {
                NumUnit.initLabel(box.cx, box.bottom - 18, this._content, 16, "Trận trước (" + MODE_NAMES[enemy.last.mode] + "): " +
                    formatDamage(enemy.last.damage) + " sát thương", gameColor.orange);
            }
            if (enemy.mode === "dummy") {
                NumUnit.initLabel(box.cx, (box.top + box.bottom) / 2, this._content, 28,
                    "5 cọc gỗ đứng yên cho bạn xả giận", cc.color.YELLOW);
            } else if (enemy.mode === "hero") {
                this.renderHeroes(box);
                if (keepY !== null && this._heroScroll) this._heroScroll.getInnerContainer().setPositionY(keepY);
            } else {
                this.renderBoss(box);
            }
        },
        renderHeroes: function (box) {
            var self = this, content = this._content, slot = 56;
            NumUnit.initLabel(box.cx, box.top - 14, content, 15,
                "Đội địch " + enemy.heroes.length + "/5 · bấm để bỏ chọn", gameColor.orange);
            for (var i = 0; i < 5; i++) {
                var x = box.cx + (i - 2) * 80, y = box.top - 58;
                if (enemy.heroes[i]) {
                    heroTile(content, x, y, enemy.heroes[i], slot, false, function (id) {
                        enemy.heroes = enemy.heroes.filter(function (other) { return other !== id; });
                        self.later(self.render);
                    });
                } else {
                    var frame = NumUnit.initImage(x, y + 9, UiRes.kuang_ninja, content);
                    if (frame) frame.setScale(slot / Math.max(frame.width, frame.height));
                }
            }
            var scrollTop = box.top - 100, scrollBottom = box.bottom + 4;
            var sw = box.width - 24, sh = Math.max(60, scrollTop - scrollBottom);
            var ids = playableHeroIds(), size = 56, cell = 72, rowH = size + 24;
            var columns = Math.max(1, Math.floor(sw / cell));
            var innerH = Math.max(sh, Math.ceil(ids.length / columns) * rowH + 6);
            var scroll = ccui.ScrollView.create();
            scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
            scroll.setSize(cc.size(sw, sh));
            scroll.setInnerContainerSize(cc.size(sw, innerH));
            scroll.setAnchorPoint(cc.p(.5, 0));
            scroll.setPosition(box.cx, scrollBottom);
            content.addChild(scroll, 4);
            var startX = (sw - columns * cell) / 2 + cell / 2;
            ids.forEach(function (id, index) {
                var col = index % columns, row = Math.floor(index / columns);
                heroTile(scroll.getInnerContainer(), startX + col * cell, innerH - 6 - row * rowH - rowH / 2,
                    id, size, enemy.heroes.indexOf(id) >= 0, function (tapped) {
                        var at = enemy.heroes.indexOf(tapped);
                        if (at >= 0) enemy.heroes.splice(at, 1);
                        else if (enemy.heroes.length >= 5) return NumUnit.prompts("Tối đa 5 tướng địch.");
                        else enemy.heroes.push(tapped);
                        self.later(self.render);
                    });
            });
            this._heroScroll = scroll;
        },
        renderBoss: function (box) {
            var self = this, content = this._content;
            var menu = cc.Menu.create();
            menu.setPosition(0, 0);
            content.addChild(menu, 5);
            var rows = [
                ["Loại Boss", enemy.bossType ? "Tinh Anh" : "Thường", function () { enemy.bossType = enemy.bossType ? 0 : 1; }],
                ["Bậc", "Bậc " + enemy.bossLv, function (step) {
                    var at = BOSS_TIERS.indexOf(enemy.bossLv);
                    enemy.bossLv = BOSS_TIERS[(at + step + BOSS_TIERS.length) % BOSS_TIERS.length];
                }],
                ["Ngày", DAY_NAMES[enemy.weekday], function (step) { enemy.weekday = (enemy.weekday + step + 8) % 8; }]
            ];
            rows.forEach(function (row, index) {
                var y = box.top - 42 - index * 60;
                NumUnit.initLabel(box.cx - 230, y, content, 22, row[0], gameColor.orange);
                NumUnit.initScale9Sprite(box.cx + 70, y, 200, 46, content, 1);
                NumUnit.initLabel(box.cx + 70, y, content, 22, row[1], cc.color.YELLOW);
                [-1, 1].forEach(function (step) {
                    var arrow = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, function () {
                        row[2](step);
                        self.later(self.render);
                    }, self);
                    arrow.setScale(.45);
                    arrow.setPosition(box.cx + 70 + step * 160, y);
                    NumUnit.initLabelYellow(arrow.width / 2, arrow.height / 2, arrow, 36, step < 0 ? "<" : ">");
                    menu.addChild(arrow);
                });
            });
            NumUnit.initLabel(box.cx, box.bottom + 20, content, 16,
                "Đội Boss giống Boss Liên Server · không tốn lượt, không tính xếp hạng", gameColor.orange);
        }
    });

    function openEnemyPicker(map) {
        if (map._trainingPicker && map._trainingPicker.getParent()) return;
        map._trainingPicker = new TrainingPicker(map);
        map.addChild(map._trainingPicker, 100);
    }

    var TrainingEmbattle = FightEmbattleView.extend({
        requestBattle: function () {
            if (this._trainingPending) return;
            var self = this;
            var ids = this.army_arr.map(function (row) { return Number(row.id); });
            if (!ids.length || ids.some(function (id) { return id > Hero.Hire_ID_BASE; })) {
                Loading.remove();
                return NumUnit.prompts("Chọn ninja của bạn để vào Phòng Tập.");
            }
            var dispatcher = EventDispatcher.shared(), command = "LocalTrainingBattle";
            this._trainingPending = true;
            function finish() {
                self._trainingPending = false;
                dispatcher.removeListenerByDelgate(self, command);
                Loading.remove();
            }
            dispatcher.addListener(command, function (cmd, packet) {
                finish();
                if (pkgReader.getPkgError(packet)) return;
                var data = getVideoBattleRecData(packet.data.fight_data);
                if (!data || !data.bm) return NumUnit.prompts("Không đọc được trận tập.");
                enemy.last = {mode: packet.data.mode || enemy.mode, damage: packet.data.total_damage || 0};
                var bm = BattleModle.getModleFromString(data.bm.split(","));
                var replay = new ReplayData(bm);
                replay.data = data;
                bm.replaydata = replay;
                bm.result = data.result;
                bm.resetForReplay();
                var bg = "res/background/bg_1028.jpg";
                Loading.loadRes(NumUnit.prepareLoadingRes([bm]).concat(res_fight, [bg]), function () {
                    var scene = new ReplayScene();
                    scene.setReplayData(bg, bm, false);
                    cc.director.runScene(scene);
                });
            }, this);
            this.scheduleOnce(function () {
                if (!self._trainingPending) return;
                finish();
                NumUnit.prompts("Chờ phản hồi quá lâu.");
            }, 20);
            Netty.shared().sendPackage(command, [ids, enemyOptions()]);
        }
    });
    var init = MapMainLayer.prototype.init_data;
    MapMainLayer.prototype.init_data = function () {
        var result = init.apply(this, arguments), map = this;
        if (this.btn_select !== MAPCONST.TAB_COMMON || !this.mapView) return result;
        var first = this.mapView.getPage ? this.mapView.getPage(0) : null;
        if (!first && this.mapView.getPages) first = this.mapView.getPages()[0];
        if (!first && this.mapView.getItems) first = this.mapView.getItems()[0];
        if (!first) return result;
        var entry = ccui.Button.create();
        entry.setTouchEnabled(true);
        entry.loadTextures("chapter_1001.png", "chapter_1001.png", "", ccui.Widget.PLIST_TEXTURE);
        entry.setScale(.68);
        entry.setPosition(812, 148);
        entry.addTouchEventListener(function (sender, type) {
            if (type === ccui.Widget.TOUCH_ENDED) openEnemyPicker(map);
        }, this);
        first.addChild(entry, 4);
        NumUnit.initLabelYellow(812, 95, first, 18, "Phòng Tập");
        return result;
    };
})();


// Local visual test for the Christmas tree event.
(function () {
    if (typeof MainSceneLayer === "undefined" || !MainSceneLayer.prototype.initPlayer) return;
    var asset = "res/lobby_noel/christmas-tree-event.png";
    var rewards = [
        {level:1, name:"Vàng", currency:"PRICE_GOLD", weight:3600, x:.30, y:.24},
        {level:1, name:"Thể lực", currency:"PRICE_SP", weight:2800, x:.69, y:.24},
        {level:1, name:"Kim cương", currency:"PRICE_STONE", weight:800, x:.57, y:.29},
        {level:1, name:"Sách EXP", id:10030, weight:2000, x:.40, y:.31},
        {level:10, name:"Vé Quét", id:40010, x:.33, y:.35},
        {level:20, name:"Tem", id:10230, x:.66, y:.35},
        {level:50, name:"Doll", id:10220, x:.50, y:.38},
        {level:101, name:"Kẹo", id:10210, weight:400, x:.36, y:.41},
        {level:201, name:"Bí", id:10140, weight:250, x:.62, y:.41},
        {level:301, name:"Huân Chương", id:10050, weight:145, x:.46, y:.46},
        {level:401, name:"Chìa khóa bạc", id:10420, weight:100, x:.40, y:.52},
        {level:501, name:"Mảnh Rasengan Vô Hình", id:31501, weight:75, x:.60, y:.54},
        {level:701, name:"Hồn Kinshiki", id:21070, weight:50, x:.46, y:.61},
        {level:901, name:"Chìa khóa sắt", id:10410, weight:40, x:.55, y:.67},
        {level:1000, name:"Chìa khóa vàng", id:10430, weight:10, x:.49, y:.75},
        {level:1, frameMarker:true},
        {"level":151,"equip":40403,"name":"Ngọc Né cấp 3","x":0.327,"y":0.469},
        {"level":151,"equip":40503,"name":"Ngọc Hút Máu cấp 3","x":0.529,"y":0.459},
        {"level":151,"equip":40603,"name":"Ngọc Sát Thương Chí Mạng cấp 3","x":0.676,"y":0.517},
        {"level":372,"equip":40404,"name":"Ngọc Né cấp 4","x":0.398,"y":0.544},
        {"level":372,"equip":40504,"name":"Ngọc Hút Máu cấp 4","x":0.593,"y":0.577},
        {"level":372,"equip":40604,"name":"Ngọc Sát Thương Chí Mạng cấp 4","x":0.307,"y":0.603},
        {"level":601,"equip":40405,"name":"Ngọc Né cấp 5","x":0.503,"y":0.623},
        {"level":601,"equip":40505,"name":"Ngọc Hút Máu cấp 5","x":0.665,"y":0.658},
        {"level":601,"equip":40605,"name":"Ngọc Sát Thương Chí Mạng cấp 5","x":0.371,"y":0.685},
        {"level":855,"equip":40406,"name":"Ngọc Né cấp 6","x":0.561,"y":0.715},
        {"level":855,"equip":40506,"name":"Ngọc Hút Máu cấp 6","x":0.435,"y":0.748},
        {"level":855,"equip":40606,"name":"Ngọc Sát Thương Chí Mạng cấp 6","x":0.597,"y":0.781}
    ];

    function levelCost(level) {
        return 4 + Math.floor((level - 1) / 100);
    }

    function progress(total) {
        var level = 1, xp = total;
        while (level < 1000 && xp >= levelCost(level)) {
            xp -= levelCost(level);
            level++;
        }
        return {level:level, xp:xp, cost:levelCost(level)};
    }

    var railwayReward = {name:"Đường Ray Noel", id:815, x:.49, y:.821};
    function rewardIcon(reward) {
        if (reward === railwayReward) return cc.Sprite.create("res/avatar_frames/815.png");
        if (reward.currency) return cc.Sprite.create(ConfigGoods2.getTexture(ConfigGoods2[reward.currency]));
        var config = reward.equip ? Config.equip[reward.equip] : Config.item[reward.id];
        return config ? NumUnit.getIconImageByData(config) : null;
    }

    function fit(icon, size) {
        var dimensions = icon.getContentSize();
        if (dimensions.width > 0 && dimensions.height > 0) {
            icon.setScale(size / Math.max(dimensions.width, dimensions.height));
        }
    }

    function menuButton(text, x, y, callback) {
        var item = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, callback);
        NumUnit.initLabelYellow(item.width / 2, item.height / 2, item, 22, text);
        item.setPosition(x, y);
        return item;
    }

    function open(scene) {
        if (scene._christmasTreeView) return;
        var tree = cc.Sprite.create(asset);
        if (!tree) return;
        var root = new cc.Layer();
        var width = WINSIZE.width, height = WINSIZE.height, center = width / 2;
        var size = Math.min(width * .76, height * .93);
        center = Math.min(center, width - size * .48);
        var positionY = size * .479 + 1;
        var totalXp = 0, remaining = 0;
        var dispatcher = EventDispatcher.shared();
        var busy = false;
        var hanging = [];
        var railwayEntry = {reward:railwayReward, icon:null};

        scene._christmasTreeView = root;
        scene._noelActivityMenu.setVisible(false);
        cc.director.getRunningScene().addChild(root, 20000);
        var visibleSize = cc.director.getVisibleSize();
        var visibleOrigin = cc.director.getVisibleOrigin();
        var shade = new cc.LayerColor(cc.color(4, 9, 20, 211),
            Math.max(width, visibleSize.width), Math.max(height, visibleSize.height));
        shade.setPosition(Math.min(0, visibleOrigin.x), Math.min(0, visibleOrigin.y));
        root.addChild(shade, -3);

        function addGlow(x, y, wide, tall, low, high, duration) {
            var glow = cc.Sprite.create("res/lobby_noel/building-glow.png");
            if (!glow) return;
            var dimensions = glow.getContentSize();
            glow.setPosition(x, y);
            glow.setScaleX(wide / dimensions.width);
            glow.setScaleY(tall / dimensions.height);
            glow.setOpacity(low);
            root.addChild(glow, -2);
            glow.runAction(cc.repeatForever(cc.sequence(cc.fadeTo(duration, high), cc.fadeTo(duration, low))));
        }
        addGlow(center, positionY + size * .02, size * 1.42, size * 1.24, 176, 224, 2.5);
        addGlow(center - size * .19, positionY - size * .13, size * .67, size * .63, 116, 179, 2.8);
        addGlow(center + size * .17, positionY - size * .04, size * .64, size * .63, 112, 170, 2.3);
        addGlow(center, positionY + size * .42, size * .46, size * .46, 177, 246, 2.0);
        var swallow = cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE,
            swallowTouches: true,
            onTouchBegan: function () { return true; }
        });
        cc.eventManager.addListener(swallow, root);

        tree.setPosition(center, positionY);
        fit(tree, size);
        root.addChild(tree);
        var treeSize = tree.getContentSize();
        var treeScale = tree.getScale();
        var levelText = new cc.LabelTTF("…", "Arial", Math.round(Math.min(23, size * .047) / treeScale));
        levelText.setColor(cc.color(80, 42, 13));
        levelText.setAnchorPoint(.5, .5);
        levelText.setPosition(treeSize.width * .50, treeSize.height * .931);
        tree.addChild(levelText, 2);
        var xpText = NumUnit.initLabelYellow(treeSize.width * .481, treeSize.height * .844, tree,
            Math.round(Math.min(13, size * .026) / treeScale), "");
        var giftX = center + size * .008;
        var giftY = positionY - size * .441;
        var milestone = NumUnit.initLabelYellow(giftX, giftY + 51, root, 15, "");
        var giftName = NumUnit.initLabelYellow(giftX, giftY + 32, root, 15, "");
        milestone.setLocalZOrder(8);
        giftName.setLocalZOrder(8);
        var status = NumUnit.initLabelYellow(Math.min(width - 108, center + size * .43),
            positionY - size * .23, root, 16, "Đang tải tiến độ…");
        status.setLocalZOrder(8);
        var queue = new cc.Node();
        root.addChild(queue, 7);
        var shownNext = null;
        var canWidth = treeSize.width * treeScale * .25;
        var canHeight = treeSize.height * treeScale * .135;
        var hitArea = cc.Sprite.create();
        hitArea.setContentSize(cc.size(canWidth, canHeight));
        var water = new cc.MenuItemSprite(hitArea, null, function () { draw(100); }, root);
        water.setPosition(center + treeSize.width * treeScale * (.29 - .5),
            positionY + treeSize.height * treeScale * (.105 - .5));
        var countText = NumUnit.initLabelYellow(treeSize.width * .304, treeSize.height * .107, tree,
            Math.round(Math.min(18, size * .035) / treeScale), "…");
        NumUnit.initLabelYellow(treeSize.width * .304, treeSize.height * .075, tree,
            Math.round(Math.min(13, size * .025) / treeScale), "Tưới 100 lần");
        var close = menuButton("Đóng", width - 75, height - 32, function () {
            if (busy) return;
            dispatcher.removeListenerByDelgate(root, "LocalChristmasTreeInfo");
            dispatcher.removeListenerByDelgate(root, "LocalChristmasTreeWater");
            dispatcher.removeListenerByDelgate(root, "LocalChristmasCommunityClaim");
            scene._christmasTreeView = null;
            scene._noelActivityMenu.setVisible(scene._shortcutsExpanded !== false);
            root.removeFromParent(true);
        });
        close.setScale(.7);
        var bulkX = Math.min(width - 104, center + size * .63);
        var results = new cc.Node();
        results.setPosition(bulkX, positionY + size * .25);
        root.addChild(results, 9);
        function quickWater(count, side) {
            var control = menuButton("Tưới " + count + " lần", 0, 21, function () { draw(count); });
            var buttonWidth = Math.min(96, width * .13);
            control.setScale(Math.min(buttonWidth / control.width, 38 / control.height));
            control.setPosition(water.x + side * (buttonWidth / 2 + 5), 21);
            return control;
        }
        var waterOne = quickWater(1, -1);
        var waterTen = quickWater(10, 1);
        function setWaterControls(enabled) {
            water.setEnabled(enabled && remaining >= 100);
            waterOne.setEnabled(enabled && remaining >= 1);
            waterTen.setEnabled(enabled && remaining >= 10);
        }
        var menu = cc.Menu.create(water, waterOne, waterTen, close);
        menu.setPosition(0, 0);
        root.addChild(menu, 20);

        var communityBars = [
            communityBar("Server này", "local", width * .20, cc.color(103, 210, 255, 255)),
            communityBar("Toàn server", "all", width * .80, cc.color(255, 201, 111, 255))
        ];
        function communityBar(title, scope, x, tint) {
            var half = Math.min(124, width * .145), y = 10;
            var draw = cc.DrawNode.create();
            draw.setPosition(x, y);
            root.addChild(draw, 10);
            function pill(left, bottom, right, top, radius, fill, border, line) {
                radius = Math.min(radius, (right-left)/2, (top-bottom)/2);
                var points = [];
                for (var i = 0; i < 4; i++) {
                    var cx = i < 2 ? right-radius : left+radius;
                    var cy = i === 0 || i === 3 ? bottom+radius : top-radius;
                    for (var j = 0; j <= 4; j++) {
                        var angle = (i-1) * Math.PI/2 + j * Math.PI/8;
                        points.push(cc.p(cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius));
                    }
                }
                draw.drawPoly(points, fill, line, border);
            }
            var label = new cc.LabelTTF(title, "Arial", 15);
            label.setAnchorPoint(0, .5);
            label.setPosition(x-half+14,y+26);
            label.setColor(cc.color(226,240,254));
            root.addChild(label, 11);
            var value = new cc.LabelTTF("…", "Arial", 15);
            value.setAnchorPoint(1, .5);
            value.setPosition(x+half-14,y+26);
            value.setColor(tint);
            root.addChild(value, 11);
            var claimButton = menuButton("Nhận quà", x, y + 60, function () {
                claimButton.setEnabled(false);
                Netty.shared().sendPackage("LocalChristmasCommunityClaim", [scope]);
            });
            claimButton.setScale(.57);
            claimButton.setVisible(false);
            menu.addChild(claimButton);
            return function (state) {
                claimButton.setVisible(!!(state && state.reward && !state.claimed));
                claimButton.setEnabled(true);
                draw.clear();
                pill(-half,0,half,42,10,cc.color(13,29,52,235),cc.color(125,170,201,175),1);
                pill(-half+12,8,half-12,15,3,cc.color(35,56,80,255),cc.color(35,56,80,255),0);
                var ratio = state ? Math.max(0, Math.min(1, state.current / state.target)) : 0;
                if (ratio > 0) {
                    var edge = -half+13 + Math.max(1,(half*2-26)*ratio);
                    pill(-half+13,9,edge,14,2.5,tint,tint,0);
                }
                var percent = Math.floor(ratio*1000000)/10000;
                value.setString(state ? (state.claimed ? "Đã nhận" : String(percent).replace(".", ",") + "%") : "—");
            };
        }
        function updateCommunity(state) {
            if (!state) return;
            communityBars[0](state.local);
            communityBars[1](state.all);
        }

        function drawProgress() {
            var state = progress(totalXp);
            var maxed = state.level === 1000;
            levelText.setString(String(state.level));
            xpText.setString(maxed ? "Tối đa" : state.xp + " / " + state.cost + " EXP");
            var nextRewards = rewards.filter(function (reward) { return !reward.frameMarker && reward.level > state.level; }).sort(function(a,b) { return a.level-b.level; }); var next = nextRewards[0];
            if (shownNext === next) return;
            shownNext = next;
            queue.removeAllChildren(true);
            milestone.setString(next ? "Cấp " + next.level + " treo thêm" : "");
            giftName.setString(next ? next.name : "");
            giftName.setScale(Math.min(1, 175 / Math.max(1, giftName.width)));
            if (!next) return;
            var upcoming = nextRewards;
            var spacing = Math.min(6, size * .01);
            upcoming.forEach(function (reward, index) {
                var icon = rewardIcon(reward);
                if (!icon) return;
                var x = giftX + index * spacing;
                var y = giftY + index * spacing * .30;
                fit(icon, Math.min(42, size * .082));
                queue.addChild(icon, upcoming.length - index);
                if (index === 0) {
                    icon.setPosition(x - size * .09, y + size * .18);
                    icon.runAction(cc.sequence(cc.moveTo(.45, cc.p(x, y)),
                        cc.moveBy(.10, cc.p(0, 5)), cc.moveBy(.12, cc.p(0, -5))));
                } else {
                    icon.setPosition(x, y);
                    icon.setOpacity(230);
                }

            });
        }

        function syncRewards() {
            if (!railwayEntry.icon) {
                var frame = rewardIcon(railwayReward);
                if (frame) {
                    fit(frame, size * .105);
                    frame.setAnchorPoint(.5, 1);
                    frame.setPosition(center + size * (railwayReward.x - .5), positionY + size * (railwayReward.y - .5));
                    root.addChild(frame, 3);
                    if (scene.animateRailwayReward) scene.animateRailwayReward(frame, false);
                    railwayEntry.icon = frame;
                }
            }
            var level = progress(totalXp).level;
            rewards.forEach(function (reward, index) {
                if (hanging[index] || reward.level > level) return;
                var icon = rewardIcon(reward);
                if (icon) {
                    fit(icon, size * .067);
                    icon.setAnchorPoint(.5, 1);
                    icon.setPosition(center + size * (reward.x - .5), positionY + size * (reward.y - .5));
                    root.addChild(icon, 3);
                }
                hanging[index] = {reward:reward, icon:icon};
                return false;
            });
        }

        function spray() {
            for (var index = 0; index < 14; index++) {
                var drop = cc.DrawNode.create();
                drop.drawDot(cc.p(0, 0), 2 + index % 2, cc.color(161, 224, 255, 220));
                drop.setPosition(center + size * (.21 + index % 4 * .025),
                    Math.min(height - 45, positionY + size * .43));
                root.addChild(drop, 5);
                drop.runAction(cc.sequence(cc.delayTime(index * .025),
                    cc.spawn(cc.moveBy(.43, cc.p(-size * (.12 + index % 4 * .025), -size * (.17 + index % 5 * .026))),
                        cc.fadeOut(.43)),
                    cc.callFunc(function (node) { node.removeFromParent(true); })));
            }
        }

        function draw(count) {
            if (busy || remaining < count) return;
            results.removeAllChildren(true);
            busy = true;
            setWaterControls(false);

            close.setEnabled(false);
            status.setString("Đang tưới nước…");
            var request = {};
            waitingForWater = request;
            Netty.shared().sendPackage("LocalChristmasTreeWater", [count]);
            root.scheduleOnce(function () {
                if (waitingForWater !== request) return;
                waitingForWater = null;
                finish("Mất kết nối. Mở lại Cây Noel để đồng bộ.");
                setWaterControls(false);

            }, 8);
        }

        var waitingForWater = null;
        function finish(text) {
            busy = false;
            close.setEnabled(true);
            setWaterControls(true);

            countText.setString(String(remaining));
            status.setString(text);
            status.setScale(Math.min(1, 174 / Math.max(1, status.width)));
        }

        function animateReward(data, entry) {
            var reward = entry.reward;
            spray();
            root.runAction(cc.sequence(cc.delayTime(.57), cc.callFunc(function () {
                tree.runAction(cc.sequence(cc.rotateTo(.23, -.65), cc.rotateTo(.33, .5), cc.rotateTo(.36, 0)));
                hanging.concat(railwayEntry).forEach(function (slot, index) {
                    if (!slot || !slot.icon) return;
                    var angle = index % 2 ? -7 : 7;
                    slot.icon.runAction(cc.sequence(cc.delayTime(index % 3 * .045), cc.rotateTo(.20, angle),
                        cc.rotateTo(.28, -angle * .72), cc.rotateTo(.28, angle * .34), cc.rotateTo(.24, 0)));
                });
            }), cc.delayTime(1.14), cc.callFunc(function () {
                if (entry.icon) {
                    entry.icon.runAction(cc.moveTo(.58, cc.p(entry.icon.x, 124)));
                }
            }), cc.delayTime(.64), cc.callFunc(function () {
                if (entry.icon) {
                    entry.icon.setPosition(center + size * (reward.x - .5), positionY + size * (reward.y - .5));
                }
                totalXp = data.xp;
                remaining = data.remaining;
                updateCommunity(data.community);
                syncRewards();
                drawProgress();
                if (data.count > 1) {
                    showResults(data.counts, data.count);
                    finish("Đã tưới " + data.count + " lần");
                } else {
                    finish(reward === railwayReward ? "Đã nhận khung Đường Ray Noel" : "Nhận " + (data.counts[data.reward] || 1) + " " + reward.name);
                }
            })));
        }

        function showResults(counts, count) {
            var slots = Object.keys(counts);
            NumUnit.initLabelYellow(0, 14, results, 17, "Quà nhận · " + count + " lượt");
            var columns = Math.min(3, slots.length);
            var columnWidth = 66;
            slots.forEach(function (key, index) {
                var reward = Number(key) === 15 ? railwayReward : rewards[Number(key)], icon = rewardIcon(reward);
                if (!icon) return;
                var x = (index % columns - (columns - 1) / 2) * columnWidth;
                var y = -10 - Math.floor(index / columns) * 45;
                fit(icon, 27);
                icon.setPosition(x, y);
                results.addChild(icon);
                var amount = String(counts[key]).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
                var label = NumUnit.initLabelYellow(x, y - 17, results, 13, "×" + amount);
                label.setScale(Math.min(1, (columnWidth - 6) / Math.max(1, label.getContentSize().width)));
            });
        }

        setWaterControls(false);

        dispatcher.addListener("LocalChristmasTreeInfo", function (cmd, packet) {
            if (pkgReader.getPkgError(packet)) {
                status.setString("Không tải được tiến độ Cây Noel.");
                return;
            }
            totalXp = packet.data.xp;
            remaining = packet.data.remaining;
            updateCommunity(packet.data.community);
            drawProgress();
            syncRewards();
            finish(remaining > 0 ? "Kiếm hôm nay: " + (packet.data.earned || 0) + "/1.000" : "Làm hoạt động để kiếm lượt tưới");
        }, root);
        dispatcher.addListener("LocalChristmasTreeWater", function (cmd, packet) {
            if (!waitingForWater) return;
            waitingForWater = false;
            if (pkgReader.getPkgError(packet)) {
                finish("Không thể tưới. Mở lại Cây Noel để đồng bộ.");
                setWaterControls(false);

                return;
            }
            var entry = hanging[packet.data.reward];
            if (packet.data.reward === 15) entry = railwayEntry;
            if (!entry) {
                finish("Tiến độ đã đổi. Mở lại Cây Noel để đồng bộ.");
                setWaterControls(false);

                return;
            }
            animateReward(packet.data, entry);
        }, root);
        syncRewards();
        dispatcher.addListener("LocalChristmasCommunityClaim", function (cmd, packet) {
            if (pkgReader.getPkgError(packet)) {
                Netty.shared().sendPackage("LocalChristmasTreeInfo", []);
                return;
            }
            updateCommunity(packet.data.community);
            finish(packet.data.amount ? "Nhận " + packet.data.amount + " Chìa khóa vàng" : "Đã nhận quà mốc này");
        }, root);
        Netty.shared().sendPackage("LocalChristmasTreeInfo", []);
    }

    var initPlayer = MainSceneLayer.prototype.initPlayer;
    MainSceneLayer.prototype.initPlayer = function () {
        var result = initPlayer.apply(this, arguments);
        var scene = this;
        function makeBadge(pressed) {
            var badge = cc.Sprite.create();
            badge.setContentSize(cc.size(84, 88));
            var rim = cc.DrawNode.create();
            rim.drawDot(cc.p(42, 49), 39, cc.color(32, 43, 61, 255));
            rim.drawDot(cc.p(42, 50), 37, cc.color(230, 238, 245, 255));
            rim.drawDot(cc.p(42, 50), 34, cc.color(122, 143, 162, 255));
            rim.drawDot(cc.p(42, 50), 32, pressed ? cc.color(63, 112, 126, 255) : cc.color(22, 66, 88, 255));
            badge.addChild(rim);
            var picture = cc.Sprite.create(asset);
            fit(picture, 59);
            picture.setPosition(42, 50);
            badge.addChild(picture);
            NumUnit.initLabelYellow(42, 14, badge, 16, "Cây Noel");
            return badge;
        }
        var button = new cc.MenuItemSprite(makeBadge(false), makeBadge(true), function () {
            open(scene);
        }, scene);
        button.setPosition(Math.min(this._noelActivityRowX, WINSIZE.width - 50), this._noelActivityRowY);
        var menu = cc.Menu.create(button);
        menu.setPosition(0, 0);
        this._noelActivityMenu = menu;
        this.addChild(menu, tagMain.PLAYER_ICON);
        return result;
    };
})();

(function () {
    var id = 814;
    var texture = "res/avatar_frames/814.png";
    function register() {
        if (typeof Config !== "undefined" && Config.item) Config.item[id] = {"id":814,"name":"Đêm Tuyết Noel","icon_id":"814","item_type":10,"quality":2,"sell_price":0,"desc":"Khung sự kiện Noel"};
        if (typeof Config !== "undefined" && Config.item) Config.item[815] = {
            id:815, name:"Đường Ray Noel", icon_id:"815", item_type:10, quality:2, sell_price:0, desc:"Thưởng vòng quay Noel"
        };
        if (!cc.spriteFrameCache.getSpriteFrame("item_815.png")) {
            cc.spriteFrameCache.addSpriteFrame(new cc.SpriteFrame("res/avatar_frames/815.png", cc.rect(0, 0, 132, 132)), "item_815.png");
        }
        var key = "item_814.png";
        if (!cc.spriteFrameCache.getSpriteFrame(key)) {
            cc.spriteFrameCache.addSpriteFrame(new cc.SpriteFrame(texture, cc.rect(0, 0, 152, 152)), key);
        }
    }
    if (typeof Player !== "undefined") {
        var reset = Player.prototype.onReset;
        Player.prototype.onReset = function () {
            register();
            return reset.apply(this, arguments);
        };
        var getFrame = Player.prototype.getFrame;
        Player.prototype.getFrame = function (icon, noSymbol) {
            var frameId = Math.floor((icon || this.icon) / 100000);
            if (frameId === id || frameId === 815) register();
            return getFrame.apply(this, arguments);
        };
    }
    register();
    function animateRailway(button, equippedOnly) {
        var ride = new cc.Node();
        ride.setContentSize(cc.size(256, 151));
        var poses = [0, 1, 2].map(function (index) {
            return cc.Sprite.create("res/avatar_frames/815-pose-" + index + ".png");
        });
        if (poses.some(function (sprite) { return !sprite; })) return;
        poses.forEach(function (sprite) {
            sprite.setPosition(128, 75.5);
            ride.addChild(sprite);
        });
        ride.setVisible(false);
        var snow = cc.DrawNode.create();
        button.addChild(snow, 3);
        button.addChild(ride, 4);
        var time = 0, previous = -1, nextGift = .24;
        var gifts = [];
        var wraps = [[229,58,66],[39,178,144],[83,138,240]];
        var giftIndex = 0;
        button.schedule(function (dt) {
            var visible = !equippedOnly || Math.floor(gamePlayer.icon / 100000) === 815;
            ride.setVisible(visible);
            snow.setVisible(visible);
            if (!visible) return;
            time += dt;
            snow.clear();
            for (var index = 0; index < 9; index++) {
                var fall = (time * (.32 + index % 3 * .045) + index * .382) % 1;
                var edgeX = index % 2 ? .91 : .09;
                var flakeX = button.width * (edgeX + Math.sin(fall * 5 + index) * .035);
                var flakeY = button.height * (.94 - fall * .88);
                var opacity = Math.round(Math.sin(fall * Math.PI) * 157);
                var ice = cc.color(231, 248, 255, opacity);
                if (index % 3 !== 0) {
                    snow.drawDot(cc.p(flakeX, flakeY), .85, ice);
                    continue;
                }
                var radius = Math.max(2.1, button.width * (.024 + index * .001));
                var origin = cc.p(flakeX, flakeY);
                for (var arm = 0; arm < 6; arm++) {
                    var angle = time * .55 + index + arm * Math.PI / 3;
                    var ux = Math.cos(angle), uy = Math.sin(angle);
                    snow.drawSegment(origin, cc.p(flakeX + ux * radius, flakeY + uy * radius), .29, ice);
                    var branch = cc.p(flakeX + ux * radius * .62, flakeY + uy * radius * .62);
                    for (var side = -1; side <= 1; side += 2) {
                        var diagonal = angle + side * .76;
                        snow.drawSegment(branch, cc.p(branch.x + Math.cos(diagonal) * radius * .32,
                            branch.y + Math.sin(diagonal) * radius * .32), .22, ice);
                    }
                }
            }
            var edge = .828, r = .185, straight = edge - 2 * r, part = straight + r * Math.PI / 2;
            var distance = (time % 7.2) / 7.2 * 4 * part;
            var side = Math.min(3, Math.floor(distance / part)), offset = distance - side * part;
            var turn = Math.max(0, (offset - straight) / r);
            var x = r + Math.min(straight, offset) + Math.sin(turn) * r, y = r * (1 - Math.cos(turn));
            var point = [[x,y],[edge-y,x],[edge-x,edge-y],[y,edge-x]][side];
            ride.setPosition(button.width * (.081 + point[0]), button.height * (.918 - point[1]));
            ride.setAnchorPoint(.5, .10);
            ride.setScale(button.width * .46 / 256);
            var direction = side * Math.PI / 2 + turn;
            ride.setRotation(direction * 180 / Math.PI);
            if (time >= nextGift) {
                var dx = Math.cos(direction), dy = -Math.sin(direction);
                var width = button.width;
                var sideSign = giftIndex % 2 ? -1 : 1;
                for (var n = 0; n < 3; n++) {
                    var speed = .047 + n * .033;
                    gifts.push({time:time + n * .042,
                        x:ride.x - dx * width * (.11 + n * .022),
                        y:ride.y - dy * width * (.11 + n * .022),
                        vx:(dy * speed * sideSign - dx * (.035 + n * .012)) * width,
                        vy:(-dx * speed * sideSign - dy * (.035 + n * .012)) * width,
                        size:width * [.024,.017,.020][n],
                        tilt:(n - 1) * .21, color:wraps[(giftIndex + n) % wraps.length]});
                }
                giftIndex++;
                nextGift = time + .38;
            }
            while (gifts.length && time - gifts[0].time >= .82) gifts.shift();
            gifts.forEach(function (gift) {
                var age = time - gift.time;
                if (age < 0) return;
                var x = gift.x + gift.vx * age, y = gift.y + gift.vy * age + 3 * Math.sin(Math.PI * age / .82);
                var half = Math.max(1, gift.size);
                var alpha = Math.round(248 * Math.min(1, (.82 - age) / .26));
                var angle = gift.tilt + age * gift.tilt;
                var cos = Math.cos(angle), sin = Math.sin(angle);
                function point(px, py) {
                    return cc.p(x + half * (px * cos - py * sin), y + half * (px * sin + py * cos));
                }
                function shape(coords, color) {
                    snow.drawPoly(coords.map(function (p) { return point(p[0], p[1]); }), color, 0, color);
                }
                var rgb = gift.color;
                var face = cc.color(rgb[0], rgb[1], rgb[2], alpha);
                var shadow = cc.color(rgb[0] * .62 | 0, rgb[1] * .62 | 0, rgb[2] * .62 | 0, alpha);
                var lid = cc.color(Math.min(255,rgb[0]+33), Math.min(255,rgb[1]+33), Math.min(255,rgb[2]+33), alpha);
                var ribbon = cc.color(255, 216, 122, alpha);
                shape([[-1,-.78],[.60,-.78],[.60,.51],[-1,.51]], face);
                shape([[.60,-.78],[1,-.51],[1,.73],[.60,.51]], shadow);
                shape([[-1.06,.42],[.61,.42],[1.04,.70],[-.64,.70]], lid);
                shape([[-.34,-.78],[-.10,-.78],[-.10,.54],[-.34,.54]], ribbon);
                shape([[-.33,.68],[-.72,1],[-.52,1.12],[-.19,.81],[.18,1.12],[.39,.98],[-.04,.68]], ribbon);
            });
            var pose = [0,1,2,1][Math.floor(time * 10) % 4];
            if (pose !== previous) {
                poses.forEach(function (sprite, index) { sprite.setVisible(index === pose); });
                previous = pose;
            }
        }, 1 / 24);
    }
    function animateNoelFrame(button, equippedOnly) {
        var effects = cc.DrawNode.create();
        button.addChild(effects, 2);
        var elapsed = 0;
        effects.schedule(function (dt) {
            effects.clear();
            if (equippedOnly && Math.floor(gamePlayer.icon / 100000) !== id) return;
            elapsed += dt;
            var w = button.width, h = button.height;
            for (var i = 0; i < 48; i++) {
                var phase = (elapsed * (.31 + i % 5 * .05) + i * .381966) % 1;
                var x = w * (.12 + (i * 37 % 76) / 100) + Math.sin(phase * 5 + i) * 2;
                var y = h * (.92 - phase * .86);
                var alpha = Math.round(Math.sin(phase * Math.PI) * 190);
                effects.drawDot(cc.p(x, y), i % 6 === 0 ? 1.85 : .95, cc.color(226, 247, 255, alpha));
                if (i % 8 === 0) {
                    for (var arm = 0; arm < 6; arm++) {
                        var angle = phase + arm * Math.PI / 3;
                        effects.drawDot(cc.p(x + Math.cos(angle) * 2.4, y + Math.sin(angle) * 2.4),
                            .5, cc.color(228, 250, 255, alpha));
                    }
                }
            }
            var orbit = (elapsed / 3.8) % 1 * 4;
            var edge = Math.floor(orbit), phaseOnEdge = orbit - edge;
            var trailX = [.09 + .81 * phaseOnEdge, .90, .90 - .81 * phaseOnEdge, .09][edge] * w;
            var trailY = [.89, .89 - .80 * phaseOnEdge, .09, .09 + .80 * phaseOnEdge][edge] * h;
            effects.drawDot(cc.p(trailX, trailY), 3.4, cc.color(101, 183, 255, 120));
            effects.drawDot(cc.p(trailX, trailY), 1.7, cc.color(228, 250, 255, 242));
            var pulse = Math.round(100 + Math.sin(elapsed * 1.8) * 90);
            effects.drawDot(cc.p(w * .82, h * .76), 4, cc.color(255, 208, 91, pulse / 3 | 0));
            effects.drawDot(cc.p(w * .82, h * .76), 1.6, cc.color(255, 244, 191, pulse));
        }, 1 / 24);
    }
    if (typeof MainSceneLayer !== "undefined") {
        MainSceneLayer.prototype.animateRailwayReward = animateRailway;
        MainSceneLayer.prototype.animateNoelAvatarFrame = function (button, equippedOnly) {
            animateNoelFrame(button, equippedOnly);
            animateRailway(button, equippedOnly);
        };
    }
    var initImage = NumUnit.initImage;
    NumUnit.initImage = function (x, y, textureName) {
        var sprite = initImage.apply(this, arguments);
        if (sprite && (textureName === "#item_814.png" || textureName === "item_814.png")) {
            animateNoelFrame(sprite, false);
        }
        if (sprite && (textureName === "#item_815.png" || textureName === "item_815.png")) animateRailway(sprite, false);
        return sprite;
    };
    var initImageTwo = NumUnit.initImageTwo;
    NumUnit.initImageTwo = function (x, y, portrait, frame) {
        if (frame !== "#item_815.png" && frame !== "item_815.png") {
            return initImageTwo.apply(this, arguments);
        }
        var overlay = cc.Sprite.create("#item_815.png");
        if (!overlay) return initImageTwo.apply(this, arguments);
        var args = Array.prototype.slice.call(arguments);
        args[3] = overlay;
        var avatar = initImageTwo.apply(this, args);
        animateRailway(overlay, false);
        return avatar;
    };
    var initButtonUI = NumUnit.initButtonUI;
    NumUnit.initButtonUI = function (normal) {
        var button = initButtonUI.apply(this, arguments);
        if (button && (normal === "#item_814.png" || normal === "item_814.png")) {
            animateNoelFrame(button, false);
        }
        if (button && (normal === "#item_815.png" || normal === "item_815.png")) animateRailway(button, false);
        return button;
    };
})();

(function () {
    if (typeof MainSceneLayer === "undefined") return;
    MainSceneLayer.prototype.openOnlineNoelGift = function () {
        var lobby = this;
        if (lobby._onlineGiftView) return;
        var root = new cc.Layer();
        lobby._onlineGiftView = root;
        var w = WINSIZE.width, h = WINSIZE.height;
        var panelW = Math.min(650,w - 36), panelH = Math.min(374,h - 30);
        var x = w / 2, y = h / 2;
        cc.director.getRunningScene().addChild(root, 20000);
        root.addChild(new cc.LayerColor(cc.color(3,9,23,172), w,h));
        cc.eventManager.addListener(cc.EventListener.create({event:cc.EventListener.TOUCH_ONE_BY_ONE,
            swallowTouches:true,onTouchBegan:function(){return true;}}),root);
        var bagFrame = cc.spriteFrameCache.getSpriteFrame("bag_mainpanel.png");
        if (!bagFrame) {
            cc.spriteFrameCache.addSpriteFrames(res.Bag_plist);
            bagFrame = cc.spriteFrameCache.getSpriteFrame("bag_mainpanel.png");
        }
        if (bagFrame) {
            var panel = new cc.Sprite(bagFrame);
            panel.setPosition(x,y);
            panel.setScaleX(panelW / panel.width);
            panel.setScaleY(panelH / panel.height);
            root.addChild(panel,1);
        } else {
            NumUnit.initScale9Sprite(x,y,panelW,panelH,root,4,1);
        }
        NumUnit.initLabelYellow(x,y+panelH/2-28,root,27,"Quà Online").setLocalZOrder(2);
        var timer = NumUnit.initLabelYellow(x,y+panelH/2-59,root,17,"Đang tải…");
        timer.setLocalZOrder(2);
        var menu = cc.Menu.create();
        menu.setPosition(0,0);
        root.addChild(menu,4);
        var dispatcher = EventDispatcher.shared(), pending = false;
        function button(px,py,text,action) {
            var btn = new cc.MenuItemImage(UiRes.button_middle_up,UiRes.button_middle_down,action,root);
            NumUnit.initLabelYellow(btn.width/2,btn.height/2,btn,23,text);
            btn.setPosition(px,py);
            btn.setScale(.62);
            menu.addChild(btn);
            return btn;
        }
        function close() {
            dispatcher.removeListenerByDelgate(root,"LocalOnlineGiftInfo");
            dispatcher.removeListenerByDelgate(root,"LocalOnlineGiftClaim");
            lobby._onlineGiftView = null;
            root.removeFromParent(true);
        }
        function refresh() {
            if (!pending) Netty.shared().sendPackage("LocalOnlineGiftInfo",[]);
        }
        function show(cmd,packet) {
            pending = false;
            if (pkgReader.getPkgError(packet)) return;
            var data = packet.data;
            timer.setString("Thời gian online hôm nay: " + Math.floor(data.seconds/60) + " phút" +
                (data.received ? "  ·  Đã nhận " + data.received + " chìa vàng" + (data.receivedTool ? " + " + data.receivedTool.amount + (data.receivedTool.id === 11021 ? " Tool 1" : " Tool") : "") : ""));
            menu.removeAllChildren(true);
            var itemLayer = root.getChildByTag(18415);
            if (itemLayer) itemLayer.removeFromParent(true);
            itemLayer = new cc.Node();
            root.addChild(itemLayer,2,18415);
            data.milestones.forEach(function (entry,index) {
                var tile = (panelW-32)/3, row = (panelH-86)/2;
                var px = x+(index%3-1)*tile;
                var py = y+panelH/2-77-row*(Math.floor(index/3)+.5);
                NumUnit.initScale9Sprite(px,py,tile-10,row-10,itemLayer,1);
                var detail = Math.max(22, Math.min(34,row*.26));
                NumUnit.initLabelYellow(px,py+detail,itemLayer,19,entry.minutes+" phút");
                function showReward(id, amount, cx, name) {
                    var icon = NumUnit.getIconImageByData(Config.item[id]);
                    if (icon) {
                        icon.setScale(27 / Math.max(1,icon.width,icon.height));
                        icon.setPosition(cx-17,py+2);
                        itemLayer.addChild(icon);
                    }
                    NumUnit.initLabelYellow(cx+9,py+2,itemLayer,14,"×"+amount+name);
                }
                showReward(10430,entry.amount,entry.tool ? px-tile*.22 : px,"");
                if (entry.tool) showReward(entry.tool.id,entry.tool.amount,px+tile*.14,
                    entry.tool.id === 11021 ? " Tool 1" : " Tool");
                var available = data.seconds >= entry.minutes*60 && !entry.claimed;
                var minutesLeft = Math.max(0, Math.ceil((entry.minutes*60-data.seconds)/60));
                if (!available) {
                    NumUnit.initLabelYellow(px,py-detail,itemLayer,15,entry.claimed ? "Đã nhận" : "Còn "+minutesLeft+" phút");
                    return;
                }
                button(px,py-detail,"Nhận quà",function () {
                    if (pending) return;
                    pending = true;
                    Netty.shared().sendPackage("LocalOnlineGiftClaim",[entry.minutes]);
                });
            });
        }
        NumUnit.initBtnClose(x+panelW/2-21,y+panelH/2-21,root,close,5);
        dispatcher.addListener("LocalOnlineGiftInfo",show,root);
        dispatcher.addListener("LocalOnlineGiftClaim",show,root);
        root.schedule(refresh,10);
        refresh();
    };
})();



;(function () {
    var assets = [[40401,"equip_40401.png"],[40402,"equip_40402.png"],[40403,"equip_40403.png"],[40404,"equip_40404.png"],[40405,"equip_40405.png"],[40406,"equip_40406.png"],[40407,"equip_40407.png"],[40408,"equip_40408.png"],[40409,"equip_40409.png"],[40410,"equip_40410.png"],[40501,"equip_40501.png"],[40502,"equip_40502.png"],[40503,"equip_40503.png"],[40504,"equip_40504.png"],[40505,"equip_40505.png"],[40506,"equip_40506.png"],[40507,"equip_40507.png"],[40508,"equip_40508.png"],[40509,"equip_40509.png"],[40510,"equip_40510.png"],[40601,"equip_40601.png"],[40602,"equip_40602.png"],[40603,"equip_40603.png"],[40604,"equip_40604.png"],[40605,"equip_40605.png"],[40606,"equip_40606.png"],[40607,"equip_40607.png"],[40608,"equip_40608.png"],[40609,"equip_40609.png"],[40610,"equip_40610.png"]];
    if (typeof cc === "undefined" || !cc.spriteFrameCache) return;
    var cache = cc.spriteFrameCache;
    var lookup = cache.getSpriteFrame;
    var paths = {};
    assets.forEach(function (entry) { paths["noel_gem_" + entry[0] + ".jpg"] = "res/gems_noel/" + entry[1]; });
    function registerGem(name) {
        var current = lookup.call(cache, name);
        if (current) return current;
        var texture = cc.textureCache.addImage(paths[name]);
        if (!texture) return null;
        var frame = cc.SpriteFrame.createWithTexture(texture, cc.rect(0,0,90,90));
        cache.addSpriteFrame(frame,name);
        return frame;
    }
    cache.getSpriteFrame = function(name) {
        var alias = typeof name === "string" && name.replace(/^equip_/, "noel_gem_");
        return paths[alias] ? registerGem(alias) : lookup.apply(this,arguments);
    };
    if (typeof Player !== "undefined" && Player.prototype.onReset) {
        var reset = Player.prototype.onReset;
        Player.prototype.onReset = function () {
            Object.keys(paths).forEach(registerGem);
            return reset.apply(this,arguments);
        };
    }

    if (typeof NumUnit !== "undefined" && NumUnit.getIconImageByData) {
        var originalIcon = NumUnit.getIconImageByData;
        NumUnit.getIconImageByData = function(data) {
            var name = data && "noel_gem_" + data.img_id + ".jpg";
            var frame = paths[name] && registerGem(name);
            return frame ? new cc.Sprite(frame) : originalIcon.apply(this,arguments);
        };
    }
})();


(function () {
    if (typeof FightLayer === "undefined" || typeof FightDataManager === "undefined" ||
        typeof BattleManager === "undefined") return;

    var layer = FightLayer.prototype;
    if (layer._mobileFps229) return;
    layer._mobileFps229 = true;

    function highSpeed() {
        return typeof BATTLE_SPEED !== "undefined" && BATTLE_SPEED === 3;
    }

    var originalRender = layer.render;
    var originalUpdate = BattleManager.prototype.update;
    var usesBudget = String(originalUpdate).indexOf("_pendingBattleSteps") >= 0;
    var installBudget = !usesBudget && typeof checkBattleModel === "function" &&
        typeof _battle_check_time === "number" && typeof BattleManager.prototype.speedSteps === "function";
    var updated = 0;
    function budgetUpdate(dt) {
        if (!this._isRunning) return;
        if (!this.replaydata && !checkBattleModel([this.orgMode])) {
            this._pendingBattleSteps = 0;
            this.battleEnd();
            return;
        }
        if (!this.replaydata) this._checkTime += dt;

        var now = Cache.getServerTime();
        var ticks = this._lastBeat == 0 ? 1 : Math.floor((now - this._battlePause - this._lastBeat) / _battle_check_time);
        if (ticks > 0) {
            var admitted = Math.min(ticks, 3);
            var due = (this._pendingBattleSteps || 0) + this.speedSteps(admitted);
            // Rebase wall time under load. Simulation ticks still advance in sequence.
            this._pendingBattleSteps = Math.min(due, 9);
            if (this._lastBeat === 0) this._lastBeat = now;
            else if (ticks > admitted || due > 9) this._lastBeat = now - this._battlePause;
            else this._lastBeat += _battle_check_time * admitted;
        }

        var beginning = Date.now();
        this._paceSteps = 0;
        for (var steps = 0; this._pendingBattleSteps > 0 && steps < 4; steps++) {
            if (steps && Date.now() - beginning >= 12) break;
            this._pendingBattleSteps--;
            this._paceSteps++;
            if (this.onProcess()) {
                this._pendingBattleSteps = 0;
                return;
            }
        }
        if (!this.replaydata && this._checkTime > this._checkcd) this._checkTime -= this._checkcd;
    }
    if (installBudget) {
        var originalBegin = BattleManager.prototype.beginWithModle;
        BattleManager.prototype.beginWithModle = function () {
            this._pendingBattleSteps = 0;
            this._paceSteps = 0;
            return originalBegin.apply(this, arguments);
        };
    }
    BattleManager.prototype.update = function (dt) {
        var start = Date.now();
        try {
            if (installBudget && (highSpeed() || this._pendingBattleSteps > 0) && !this.isCheck()) {
                return budgetUpdate.call(this, dt);
            }
            return originalUpdate.apply(this, arguments);
        } finally { updated = Date.now() - start; }
    };
    usesBudget = usesBudget || installBudget;
    layer.render = function (dt) {
        var start = Date.now();
        updated = 0;
        var manager = BattleManager.shared();
        var paced = installBudget && highSpeed() && !manager.isCheck() && manager._isRunning;
        var result;
        if (paced && dt > 0) {
            var ratio = this._paceManager === manager && this._paceRatio !== undefined ? this._paceRatio : 1;
            this._paceManager = manager;
            manager._paceSteps = 0;
            result = originalRender.call(this, dt * ratio);
            var achieved = Math.min(1, manager._paceSteps * _battle_check_time / 1000 / dt);
            this._paceRatio = ratio * 0.75 + achieved * 0.25;
        } else {
            this._paceManager = null;
            this._paceRatio = 1;
            result = originalRender.apply(this, arguments);
        }
        var end = Date.now();
        var speed = manager.getSpeed();
        var stats = this._mobileFpsSample;
        if (!stats || stats.speed !== speed) {
            stats = this._mobileFpsSample = { speed: speed, since: end, frames: 0, render: 0, sim: 0, pending: 0 };
            cc.log("[BattleFPS269] active speed=" + speed + " budget=" + usesBudget);
        }
        stats.frames++;
        stats.render += end - start;
        stats.sim += updated;
        stats.pending = Math.max(stats.pending, BattleManager.shared()._pendingBattleSteps || 0);
        if (end - stats.since >= 3000) {
            cc.log("[BattleFPS269] speed=" + speed +
                " fps=" + Math.round(1000 * stats.frames / (end - stats.since)) +
                " avgRenderMs=" + (stats.render / stats.frames).toFixed(2) +
                " avgSimMs=" + (stats.sim / stats.frames).toFixed(2) +
                " maxPending=" + stats.pending);
            stats.since = end;
            stats.frames = stats.render = stats.sim = stats.pending = 0;
        }
        return result;
    };
    cc.log("[BattleFPS269] hook loaded; budget=" + usesBudget);
})();


(function () {
    if (typeof FightLayer === "undefined" || typeof BattleManager === "undefined" ||
        typeof FightDataManager === "undefined") return;
    var layer = FightLayer.prototype;
    if (layer._profileCallbacks270) return;
    layer._profileCallbacks270 = true;
    var manager = BattleManager.prototype, presenter = FightDataManager.prototype;
    var update = manager.update, render = layer.render;
    var active = null, depth = 0, inUpdate = false;
    var handlers = {
        onCastHandler: "cast", onHurtHandler: "hurt", onHealHandler: "hp",
        onBuffStartHandler: "buff", onBuffEndHandler: "buff", onNewUnitJoin: "join",
        onBreakCastHandler: "interrupt"
    };
    Object.keys(handlers).forEach(function (name) {
        var original = presenter[name];
        if (typeof original !== "function") return;
        var series = handlers[name];
        presenter[name] = function () {
            if (!active || !inUpdate || depth) return original.apply(this, arguments);
            var sample = active, start = Date.now();
            depth++;
            try { return original.apply(this, arguments); }
            finally {
                depth--;
                var elapsed = Date.now() - start;
                sample.callbackMs += elapsed;
                sample.byType[series] = (sample.byType[series] || 0) + elapsed;
                sample.counts[series] = (sample.counts[series] || 0) + 1;
            }
        };
    });
    manager.update = function () {
        if (!active) return update.apply(this, arguments);
        var sample = active, start = Date.now();
        var previous = inUpdate;
        inUpdate = true;
        try { return update.apply(this, arguments); }
        finally { inUpdate = previous; sample.updateMs += Date.now() - start; }
    };
    layer.render = function () {
        var current = BattleManager.shared();
        var speed = current.getSpeed();
        if (speed !== 3 || !current._isRunning || current.isCheck()) {
            this._callbackSample270 = null;
            return render.apply(this, arguments);
        }
        var start = Date.now();
        var sample = this._callbackSample270 || (this._callbackSample270 = {
            since: start, frames: 0, updateMs: 0, callbackMs: 0, byType: {}, counts: {}
        });
        var previous = active;
        active = sample;
        try { return render.apply(this, arguments); }
        finally {
            active = previous;
            sample.frames++;
            var now = Date.now();
            if (now - sample.since >= 3000) {
                var categories = Object.keys(sample.counts).map(function (key) {
                    return key + "=" + sample.byType[key] + "ms/" + sample.counts[key];
                });
                cc.log("[BattleProfile270] fps=" + Math.round(sample.frames * 1000 / (now - sample.since)) +
                    " updateMs/frame=" + (sample.updateMs / sample.frames).toFixed(2) +
                    " callbacksMs/frame=" + (sample.callbackMs / sample.frames).toFixed(2) +
                    " otherMs/frame=" + (Math.max(0, sample.updateMs - sample.callbackMs) / sample.frames).toFixed(2) +
                    " " + categories.join(" "));
                this._callbackSample270 = null;
            }
        }
    };
    cc.log("[BattleProfile270] ready");
})();


(function () {
    if (typeof BattleUnit === "undefined" || BattleUnit.prototype._debuffScan271) return;
    var controls = Object.create(null), penalties = Object.create(null);
    [SKILLEFFECT_STUN, SKILLEFFECT_SILENT, SKILLEFFECT_CHARM, SKILLEFFECT_DISSAPEAR, SKILLEFFECT_STOP, SKILLEFFECT_FROG, SKILLEFFECT_SHUILAO, SKILLEFFECT_SLEEP, SKILLEFFECT_BUFFLIMIT].forEach(function (type) { controls[type] = true; });
    [SKILLEFFECT_MAXHP, SKILLEFFECT_MAGICDMGUP, SKILLEFFECT_PHYSICDMGUP, SKILLEFFECT_PHYSICDEFUP, SKILLEFFECT_MAGICDEFUP, SKILLEFFECT_ATTACKSPEEDUP, SKILLEFFECT_PHYSICDAMAGEABSORB, SKILLEFFECT_MAGICDAMAGEABSORB, SKILLEFFECT_HEALEFFECT, SKILLEFFECT_POWERLIMIT].forEach(function (type) { penalties[type] = true; });
    function hasDebuff(unit, extended) {
        var actions = unit.actions;
        if (!actions.length) return null;
        for (var i = 0; i < actions.length; i++) {
            var skill = actions[i].skill, effects = skill.effects;
            for (var j = 0; j < effects.length; j++) {
                var effect = effects[j];
                if (!effect.isactive || !(effect.removePoint < _timemax_)) continue;
                var status = Number(effect.buffStatus);
                if (!(controls[status] || (extended && status === SKILLEFFECT_STUN_EXT) ||
                    (penalties[status] && effect.buffEffVal < 0) ||
                    (status === SKILLEFFECT_DAMAGECOPY && effect.feedbackTarget === unit))) continue;
                if (skill.config.getValByKey("type") != SKILLTYPE_PASSIVE) return true;
                break;
            }
        }
        return false;
    }
    BattleUnit.prototype.hasDebuff = function () { return hasDebuff(this, false); };
    BattleUnit.prototype.hasDebuffEx = function () { return hasDebuff(this, true); };
    BattleUnit.prototype._debuffScan271 = true;
    cc.log("[BattleProfile271] live debuff scan optimized");
})();


// Request one inventory snapshot on clients that can apply it in one pass.
(function () {
    if (typeof Netty === "undefined" || typeof EventDispatcher === "undefined" ||
        typeof SVRCMD === "undefined" || !SVRCMD.GetSecrets) return;

    var command = SVRCMD.GetSecrets;
    var send = Netty.prototype.sendPackage;
    var dispatch = EventDispatcher.prototype.dispatchEvent;

    Netty.prototype.sendPackage = function (cmd, params) {
        if (cmd === command && Array.isArray(params) && !params.length &&
            typeof gamePlayer !== "undefined" && gamePlayer &&
            typeof gamePlayer.updateTacticsBatch === "function")
            return send.call(this, cmd, ["secret_snapshot_v1"]);
        return send.apply(this, arguments);
    };

    EventDispatcher.prototype.dispatchEvent = function (key, packet) {
        var data = packet && packet.data;
        if (key === command && data && data.snapshot === true && Array.isArray(data.secrets) &&
            !pkgReader.getPkgError(packet) && typeof gamePlayer !== "undefined" && gamePlayer &&
            typeof gamePlayer.updateTacticsBatch === "function") {
            gamePlayer.updateTacticsBatch(data.secrets);
            // The existing login listener still advances to ChapterInfo.
            var forwarded = {}, applied = {};
            Object.keys(packet).forEach(function (name) { forwarded[name] = packet[name]; });
            Object.keys(data).forEach(function (name) { applied[name] = data[name]; });
            applied.secrets = [];
            forwarded.data = applied;
            return dispatch.call(this, key, forwarded);
        }
        return dispatch.apply(this, arguments);
    };
})();


// SS1 decorations begin
(function () {
    if (typeof BaseLayer === "undefined" || typeof gamePlayer === "undefined" || !gamePlayer || typeof SelectFrameView === "undefined" || typeof AboardView === "undefined" || typeof PkVo === "undefined") return;
var SS1ChatStyleItems = [{"id":98101,"kind":"background","name":"Nền Lam Đêm","color":"#112745","accent":"#294775"},{"id":98102,"kind":"background","name":"Nền KING OF SS1","color":"#18162C","accent":"#51426F","set":"king-of-ss1"},{"id":98103,"kind":"border","name":"Viền KING OF SS1","color":"#F4E7FE","accent":"#8E78BA","set":"king-of-ss1"},{"id":98104,"kind":"border","name":"Viền Hoàng Kim","color":"#F3D398","accent":"#A97B48"},{"id":98106,"kind":"background","name":"Nền KING OF SS2","color":"#111317","accent":"#C43422","set":"king-of-ss2"},{"id":98107,"kind":"border","name":"Viền KING OF SS2","color":"#F4E5C8","accent":"#C43422","set":"king-of-ss2"}];
var SS1Decorations = (function () {
    var seasonFrames = {816: {sheet: 'frame', season: 'SS1'}, 817: {sheet: 'frame2', season: 'SS2'}};
    var seasonFrameIds = [817, 816];
    function ensureSS1FrameConfig() {
        if (typeof Config === "undefined" || !Config.item) return;
        seasonFrameIds.forEach(function (id) {
            if (!Config.item[id]) Config.item[id] = {id: id, name: "Khung Avatar " + seasonFrames[id].season, icon_id: String(id), item_type: 10, quality: 2, sell_price: 0, desc: "Khung avatar mùa " + seasonFrames[id].season};
        });
        [[98106, "Nền KING OF SS2"], [98107, "Viền KING OF SS2"], [98108, "Danh hiệu KING OF SS2"]].forEach(function (entry) {
            if (!Config.item[entry[0]]) Config.item[entry[0]] = {id: entry[0], name: entry[1], icon_id: "1004", item_type: 5, quality: 4, sell_price: 0, desc: "Trang bị trong Hồ sơ > Trang trí."};
        });
    }
    ensureSS1FrameConfig();
    if (typeof Config !== "undefined" && typeof Config.initItem === "function") {
        var initSS1Items = Config.initItem;
        Config.initItem = function () {
            var result = initSS1Items.apply(this, arguments);
            ensureSS1FrameConfig();
            return result;
        };
    }
    if (typeof Player !== "undefined" && typeof Player.prototype.updateItem === "function") {
        var updateSS1Inventory = Player.prototype.updateItem;
        Player.prototype.updateItem = function (data) {
            if (data) ensureSS1FrameConfig();
            return updateSS1Inventory.apply(this, arguments);
        };
    }
    if (typeof SelectFrameView !== "undefined" && typeof SelectFrameView.prototype.initData === "function") {
        var initSS1FrameList = SelectFrameView.prototype.initData;
        SelectFrameView.prototype.initData = function () {
            ensureSS1FrameConfig();
            this._ss1OwnedFrameShown = {};
            return initSS1FrameList.apply(this, arguments);
        };
        var addSS1FrameRow = SelectFrameView.prototype.addFrame;
        SelectFrameView.prototype.addFrame = function (config) {
            var shown = this._ss1OwnedFrameShown || (this._ss1OwnedFrameShown = {}), self = this;
            if (shown[Number(config.id)]) return;
            var result = addSS1FrameRow.apply(this, arguments);
            if (Number(config.id) === 0) seasonFrameIds.forEach(function (id) {
                if (!gamePlayer.items.some(function (item) { return Number(item.id) === id && item.amount > 0; })) return;
                prepareFrame(id);
                addSS1FrameRow.call(self, Config.item[id], false);
                shown[id] = true;
            });
            return result;
        };
    }
    if (typeof Config !== "undefined" && Config.item) {
        ensureSS1FrameConfig();
        SS1ChatStyleItems.forEach(function (item) {
            if (!Config.item[item.id]) Config.item[item.id] = {id:item.id, name:item.name, icon_id:"1004", item_type:5, quality:4, sell_price:0, desc:"Trang bị trong Hồ sơ > Trang trí."};
        });
    }
    // width, height, columns, frames, seconds per frame, visible height, height of the row itself (the rest spills over)
    var sheets = {
        frame: [180, 180, 6, 36, 1 / 15], title: [252, 86, 6, 36, 1 / 15, 70], rain: [640, 96, 4, 32, 0.05],
        frame2: [180, 180, 6, 60, 1 / 20], title2: [360, 120, 6, 48, 1 / 16],
        'chat-98106': [688, 96, 3, 36, 1 / 14], 'chat-98107': [688, 128, 3, 36, 1 / 14, 0, 96]
    };
    function titleKind(id) { return Number(id) === 3 ? 'title2' : Number(id) === 2 ? 'rain' : 'title'; }
    var cachedFrames = {};
    var kingSet = SS1ChatStyleItems.filter(function (item) { return !!item.set; });

    function frames(kind) {
        if (cachedFrames[kind]) return cachedFrames[kind];
        var size = sheets[kind], result = [];
        var texture = 'res/ss1/' + kind + '.png';
        for (var i = 0; i < size[3]; i++) {
            var frame = new cc.SpriteFrame(texture, cc.rect(i % size[2] * size[0], Math.floor(i / size[2]) * size[1], size[0], size[5] || size[1]));
            var name = 'ss1_' + kind + '_' + i;
            cc.spriteFrameCache.addSpriteFrame(frame, name);
            result.push(name);
        }
        cachedFrames[kind] = result;
        return result;
    }

    function animate(parent, kind, x, y, width) {
        if(kind==="rain") width*=1.28;
        if (kind === 'title2') width *= 360 / 302.4;
        var sequence = frames(kind);
        var node = cc.Sprite.create('#' + sequence[0]);
        node.setPosition(x, kind === 'title' ? y + 8 * width / sheets[kind][0] : y);
        node.setScale(width / sheets[kind][0]);
        parent.addChild(node, 5);
        var step = 0;
        node.schedule(function () {
            step = (step + 1) % sequence.length;
            node.setSpriteFrame(sequence[step]);
        }, sheets[kind][4]);
        return node;
    }

    function frameOf(icon) { return Math.floor(Number(icon) / 100000); }
    function isFrame(icon) { return !!seasonFrames[frameOf(icon)]; }

    function prepareFrame(id) {
        var name = 'item_' + id + '.png';
        if (!cc.spriteFrameCache.getSpriteFrame(name))
            cc.spriteFrameCache.addSpriteFrame(cc.spriteFrameCache.getSpriteFrame(frames(seasonFrames[id].sheet)[0]), name);
    }

    function request(owner, params, callback, command) {
        command = command || 'ChatDecorations';
        if (owner._ss1Pending || !Netty.shared().isConnected()) return;
        owner._ss1Pending = true;
        EventDispatcher.shared().addListener(command, function (cmd, packet) {
            EventDispatcher.shared().removeListenerByDelgate(owner, command);
            owner._ss1Pending = false;
            if (!pkgReader.getPkgError(packet)) {
                try { callback(packet.data); }
                catch (error) { cc.log('[SS1] ' + error); }
            }
        }, owner);
        Netty.shared().sendPackage(command, params);
    }

    function styleSprite(parent, path, x, y, width, height, depth) {
        var sprite = cc.Sprite.create(path);
        sprite.setPosition(x, y);
        sprite.setScaleX(width / sprite.width);
        sprite.setScaleY(height / sprite.height);
        parent.addChild(sprite, depth);
        return sprite;
    }

    function paintAnimatedStyle(parent, kind, x, y, width, height, depth, moving) {
        var sequence = frames(kind), size = sheets[kind];
        var node = cc.Sprite.create('#' + sequence[0]);
        node.setPosition(x, y);
        node.setScaleX(width / size[0]);
        node.setScaleY(height / (size[6] || size[1]));
        parent.addChild(node, depth);
        if (!moving) return;
        var step = 0;
        node.schedule(function () {
            step = (step + 1) % sequence.length;
            node.setSpriteFrame(sequence[step]);
        }, size[4]);
    }

    function paintChatStyle(parent, style, x, y, width, height, animateStyle) {
        var painted = false;
        ['background', 'border'].forEach(function (kind, index) {
            var id = style[kind];
            var item = SS1ChatStyleItems.filter(function (entry) { return entry.id === id && entry.kind === kind; })[0];
            if (!item) return;
            var path = 'res/ss1/chat-' + id;
            if (sheets['chat-' + id]) {
                paintAnimatedStyle(parent, 'chat-' + id, x, y, width, height, -4 + index * 2, animateStyle);
                painted = true;
                return;
            }
            styleSprite(parent, path + '.png', x, y, width, height, -4 + index * 2);
            if (animateStyle && item.set === 'king-of-ss1') {
                var glint = styleSprite(parent, path + '-glint.png', x, y, width, height, -3 + index * 2);
                var phase = Math.random() * Math.PI * 2;
                glint.setOpacity(54);
                glint.schedule(function () {
                    phase = (phase + 0.18) % (Math.PI * 2);
                    glint.setOpacity(Math.round(14 + 82 * (0.5 + 0.5 * Math.sin(phase))));
                }, 1 / 12);
            }
            painted = true;
        });
        return painted;
    }

    function renderChatStyle(row, height) {
        if (!row._obj || !row._obj.chat_style) return;
        var style;
        try { style = JSON.parse(row._obj.chat_style); } catch (_) { return; }
        // The native chat scroll views center 700-wide rows inside a 710-wide clip.
        return style && paintChatStyle(row, style, 0, 0, 710, height, true);
    }

    function pickerButton(menu, x, y, text, action, owner) {
        var button = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, action, owner);
        button.setPosition(x, y);
        NumUnit.initLabelWithStrParser(button.width / 2, button.height / 2, button, text, null, null, null, null, null, null, null, gameColor.btn_yellow, 3);
        menu.addChild(button);
        return button;
    }

    var DecorationPicker = BaseLayer.extend({
        ctor: function (onChange) {
            this._super();
            this.bgTouch = true;
            this._changed = onChange;
            this._kind = 'background';
            var panel = NumUnit.initScale9Sprite(0, 0, 710, 440, null, 4);
            this._ss1Panel = NumUnit.initPopupBg(WINSIZE.width / 2, WINSIZE.height / 2, panel, this);
            NumUnit.initBtnClose(WINSIZE.width / 2 + 338, WINSIZE.height / 2 + 205, this, this.onClose, 2);
            var heading = NumUnit.initImage(355, 398, resPlist.title_floor, panel);
            NumUnit.initLabel(heading.width / 2, heading.height / 2, heading, 28, 'Trang trí', gameColor.gold);
            this._tabs = cc.Node.create();
            panel.addChild(this._tabs, 2);
            this._options = cc.Node.create();
            panel.addChild(this._options, 1);
            this.renderTabs();
            NumUnit.initLabel(355, 160, this._options, 22, 'Đang tải trang trí…', gameColor.gold);
            this.refresh([]);
        },
        renderTabs: function () {
            var self = this;
            this._tabs.removeAllChildren();
            [['background', 'Nền chat'], ['border', 'Viền chat'], ['title', 'Danh hiệu']].forEach(function (tab, index) {
                if(self._data && self._data.rain_only && tab[0]!=='title')return;
                var active = self._kind === tab[0];
                var button = NumUnit.initButtonUI(active ? ChatRes.tabs_chat_down : ChatRes.tabs_chat_up, ChatRes.tabs_chat_down, function () {
                    if (self._kind === tab[0]) return;
                    self._kind = tab[0];
                    self._choice = null;
                    self.renderTabs();
                    self.renderOptions();
                }, self);
                button.setPosition(self._data && self._data.rain_only ? 355 : 155 + index * 200, 340);
                self._tabs.addChild(button);
                NumUnit.initLabel(button.x, button.y, self._tabs, 21, tab[1], active ? gameColor.gold : cc.color.WHITE);
            });
        },
        refresh: function (params) {
            var self = this;
            request(this, params, function (data) {
                self._data = data; if(data.rain_only){ self._kind='title'; self.renderTabs(); }
                self._changed(data.selected.title);
                self.renderOptions();
            });
        },
        renderOptions: function () {
            if (!this._data) return;
            var self = this, kind = this._kind, data = this._data;
            this._options.removeAllChildren();
            var items = kind === 'title' ? (data.rain_only?[]:[{id:3,name:'KING OF SS2',set:'king-of-ss2'},{id:1,name:'KING OF SS1',set:'king-of-ss1'}]).concat(data.owns_rain?[{id:2,name:'Đệ Nhất Làng Mưa'}]:[]) : SS1ChatStyleItems.filter(function (item) {
                return item.kind === kind;
            });
            var equipped = data.selected[kind] || 0;
            var selected = !this._choice ? equipped : this._choice.id;
            var list = new ccui.ListView();
            list.setDirection(ccui.ScrollView.DIR_VERTICAL);
            list.setSize(cc.size(292, 276));
            list.setPosition(22, 26);
            this._options.addChild(list);
            function owned(item) {
                return item.id === 0 || (kind === 'title' || item.title ? (item.id === 3 ? data.owned.indexOf(98108) >= 0 : item.id===2 ? data.owns_rain : data.owns_title) : data.owned.indexOf(item.id) !== -1);
            }
            items.concat([{id: 0, name: 'Mặc định'}]).forEach(function (option) {
                var row = new ccui.Layout();
                row.setContentSize(292, 87);
                var surface = NumUnit.initImage(144, 44, option.id === selected ? ChatRes.tabs_chat_down : ChatRes.tabs_chat_up, row);
                surface.setScaleX(282 / surface.width);
                surface.setScaleY(75 / surface.height);
                var socket = NumUnit.initImage(39, 44, '#item_frame_4.png', row);
                socket.setScale(56 / socket.width);
                var chip = cc.Node.create();
                chip.setPosition(39, 44);
                row.addChild(chip, 2);
                if (kind === 'title' && option.id) animate(chip, titleKind(option.id), 0, 0, 49);
                else if (option.id) {
                    var style = {background: 0, border: 0};
                    style[kind] = option.id;
                    paintChatStyle(chip, style, 0, 0, 47, 34);
                } else NumUnit.initLabel(0, 0, chip, 20, '—', gameColor.gold);
                NumUnit.initLabel(78, 54, row, 21, option.name, cc.color.WHITE, null, 0, 0, 0, 0.5);
                if (option.id === equipped) {
                    var mark = NumUnit.initImage(85, 28, BagRes.bag_icon_greenconfirm, row);
                    mark.setScale(0.65);
                    NumUnit.initLabel(101, 28, row, 16, 'Đang dùng', gameColor.gold, null, 0, 0, 0, 0.5);
                } else if (!owned(option)) {
                    NumUnit.initImage(88, 28, resPlist.icon_lock, row).setScale(0.65);
                    NumUnit.initLabel(103, 28, row, 16, 'Chưa sở hữu', gameColor.gold, null, 0, 0, 0, 0.5);
                }
                row.setTouchEnabled(true);
                row.addTouchEventListener(function (_, event) {
                    if (event !== ccui.Widget.TOUCH_ENDED || option.id === selected) return;
                    self._choice = option;
                    self.renderOptions();
                }, self);
                list.pushBackCustomItem(row);
            });
            var option = this._choice || items.filter(function (item) { return item.id === equipped; })[0] || {id: 0, name: 'Mặc định'};
            var selectedStyle = {background: data.selected.background, border: data.selected.border, title: data.selected.title};
            selectedStyle[kind] = option.id;
            var preview = cc.Node.create();
            preview.setPosition(504, 161);
            this._options.addChild(preview);
            NumUnit.initLabel(0, 96, preview, 24, option.name, gameColor.gold);
            NumUnit.initLabel(0, 67, preview, 17, 'Xem trước', cc.color.WHITE);
            var backing = NumUnit.initImage(0, 0, ChatRes.tabs_chat_up, preview, -5);
            backing.setScaleX(354 / backing.width);
            backing.setScaleY(105 / backing.height);
            paintChatStyle(preview, selectedStyle, 0, 0, 354, 105, true);
            var name = NumUnit.initLabel(-158, 19, preview, 20, gamePlayer.team_name || 'Nhẫn giả', gameColor.gold, null, 0, 0, 0, 0.5);
            if (Number(selectedStyle.title) > 0 && name.width > 180) name.setScaleX(180 / name.width);
            NumUnit.initLabel(-158, -17, preview, 20, 'Tin nhắn mẫu', cc.color.WHITE, null, 0, 0, 0, 0.5);
            if (Number(selectedStyle.title) > 0) animate(preview, titleKind(selectedStyle.title), 94, 19, 124);
            var menu = cc.Menu.create();
            menu.setPosition(0, 0);
            this._options.addChild(menu, 1);
            var setName = option.set || 'king-of-ss1';
            var setItems = kingSet.filter(function (item) { return item.set === setName; });
            var setTitle = setName === 'king-of-ss2' ? 3 : 1;
            var setOwned = owned({id: setTitle, title: true}) && setItems.every(function (item) { return data.owned.indexOf(item.id) !== -1; });
            var setEquipped = Number(data.selected.title) === setTitle && setItems.every(function (item) { return data.selected[item.kind] === item.id; });
            var canEquipSet = setOwned && !setEquipped;
            if (owned(option) && option.id !== equipped) {
                pickerButton(menu, canEquipSet ? 414 : 504, 60, option.id === 0 ? 'Tháo' : 'Trang bị', function () {
                    self.refresh([kind, option.id]);
                }, self);
            }
            if (canEquipSet) pickerButton(menu, 594, 60, 'Trang bị cả bộ', function () {
                self.refresh(['set', setName]);
            }, self);
        },
        onExit: function () {
            EventDispatcher.shared().removeListenerByDelgate(this, 'ChatDecorations');
            this._super();
        }
    });

    function install() {
        var getFrame = gamePlayer.getFrame;
        gamePlayer.getFrame = function (icon) {
            if (isFrame(icon || this.icon)) prepareFrame(frameOf(icon || this.icon));
            return getFrame.apply(this, arguments);
        };
        var addFrame = SelectFrameView.prototype.addFrame;
        SelectFrameView.prototype.addFrame = function (config) {
            if (seasonFrames[Number(config.id)]) prepareFrame(Number(config.id));
            return addFrame.apply(this, arguments);
        };
        var onTip = SelectFrameView.prototype.onTip;
        SelectFrameView.prototype.onTip = function (target) {
            if (seasonFrames[Number(target.tag)]) return NumUnit.prompts('Chưa sở hữu khung avatar ' + seasonFrames[Number(target.tag)].season + '.');
            return onTip.apply(this, arguments);
        };
        var initTeam = AboardView.prototype.initTeam;
        AboardView.prototype.initTeam = function () {
            initTeam.apply(this, arguments);
            var self = this, bg = this._bg;
            function preview(id) {
                if (self._ss1TitlePreview) self._ss1TitlePreview.removeFromParent(true);
                self._ss1TitlePreview = Number(id) > 0 ? animate(bg, titleKind(id), bg.width - 122, bg.height - 195, 132) : null;
            }
            request(this, [], function (data) {
                if (!data.available) return;
                var children = bg.getChildren();
                for (var i = 0; i < children.length; i++) {
                    if (!(children[i] instanceof cc.Menu)) continue;
                    pickerButton(children[i], bg.width - 122, bg.height - 132, 'Trang trí', function () {
                        try { self.addChild(new DecorationPicker(preview), 3); }
                        catch (error) { cc.log('[SS1 picker] ' + error); }
                    }, self);
                    break;
                }
                preview(data.title_id);
            }, 'SetChatTitle');
        };
        var exit = AboardView.prototype.onExit;
        AboardView.prototype.onExit = function () {
            EventDispatcher.shared().removeListenerByDelgate(this, 'SetChatTitle');
            return exit.apply(this, arguments);
        };
        var pkVo = PkVo.prototype.ctor;
        PkVo.prototype.ctor = function (data) {
            pkVo.apply(this, arguments);
            this.player_title_id = data.player_title_id;
            this.chat_style = data.chat_style;
        };
        if (typeof PkRankItemRender !== "undefined") hookRank(PkRankItemRender, 1, 'right');
        if (typeof ShadowRankItemRender !== "undefined") hookRank(ShadowRankItemRender, 0, 'right');
        if (typeof NoEndRankItem !== "undefined") hookRank(NoEndRankItem, 0, 'tower');
        if (typeof CrossPkRankItemRender !== "undefined") hookRank(CrossPkRankItemRender, 0, 'cross');
        if (typeof CrossShadowRankItemRender !== "undefined") hookRank(CrossShadowRankItemRender, 0, 'cross');
        if (typeof CrossBossRankItemRender !== "undefined") hookRank(CrossBossRankItemRender, 0, 'boss');
        if (typeof Cross3v3RankItemRender !== "undefined") hookRank(Cross3v3RankItemRender, 0, 'cross');
    }

    function hookRank(type, index, layout) {
        var ctor = type.prototype.ctor;
        type.prototype.ctor = function () {
            builtAvatars = [];
            ctor.apply(this, arguments);
            var row = arguments[index], avatars = builtAvatars;
            builtAvatars = [];
            var size = this.getContentSize();
            if (!row) return;
            if (row.chat_style && row.chat_style.border) avatars.forEach(function (avatar) { avatar.setScale(avatar.getScale() * 0.8); });
            if (row.chat_style && (row.chat_style.background || row.chat_style.border)) {
                var panel = this.getChildren().filter(function (node) {
                    return node.x === 0 && node.y === 0 && Math.abs(node.width * node.getScaleX() - size.width) < 2 &&
                        Math.abs(node.height - size.height) < 2;
                })[0];
                if (panel) {
                    panel.getChildren().forEach(function (child) { child.setLocalZOrder(Math.max(1, child.getLocalZOrder())); });
                    var style = cc.Node.create();
                    panel.addChild(style, 0);
                    paintChatStyle(style, row.chat_style, panel.width / 2, panel.height / 2, panel.width, panel.height, true);
                }
            }
            if (!Number(row.player_title_id)) return;
            if (layout === 'cross') rankTitle(this, row, 541, size.height / 2, 156);
            else if (layout === 'boss') rankTitle(this, row, 470, size.height * 0.73, 127);
            else if (layout === 'tower') rankTitle(this, row, size.width - 151, size.height * 0.68, 145);
            else rankTitle(this, row, size.width - 133, size.height / 2, 224);
        };
    }

    function chatFrame(row, button, icon, width) {
        if (!isFrame(icon)) return;
        stopFrame(button);
        button.setOpacity(0);
        var style = row._obj && row._obj.chat_style;
        try { if (typeof style === "string") style = JSON.parse(style); } catch (_) { style = null; }
        var fit = style && style.border ? 0.9 : 1;
        if (fit < 1) row.getChildren().forEach(function (node) {
            if (node !== button && node.x === button.x && node.y === button.y) node.setScale(node.getScale() * fit);
        });
        animate(row, seasonFrames[frameOf(icon)].sheet, button.x, button.y, width * fit);
    }

    function chatTitle(row, x, right, y) {
        if (!Number(row._obj.player_title_id)) return x;
        var width = Math.min(162, right - x - 10);
        if (width < 72) return x;
        if(Number(row._obj.player_title_id)===2) width*=0.92;
        animate(row, titleKind(row._obj.player_title_id), x + 10 + width / 2, y, width);
        return x + 10 + width;
    }

    function rankTitle(parent, row, x, y, width) {
        if (Number(row.player_title_id) > 0) animate(parent, titleKind(row.player_title_id), x, y, width);
    }

    // Season frames are drawn from the still 'item_<id>.png'; keep stepping the sheet on whatever shows it.
    function seasonOf(key) {
        var match = /^#?item_(\d+)\.png$/.exec(typeof key === 'string' ? key : '');
        return match && seasonFrames[match[1]] ? Number(match[1]) : 0;
    }

    function playFrame(node, id, show) {
        stopFrame(node);
        if (!id) return;
        var kind = seasonFrames[id].sheet, sequence = frames(kind), step = 0;
        node._seasonTick = function () {
            step = (step + 1) % sequence.length;
            show(sequence[step]);
        };
        node.schedule(node._seasonTick, sheets[kind][4]);
    }

    function stopFrame(node) {
        if (node._seasonTick) node.unschedule(node._seasonTick);
        node._seasonTick = null;
    }

    function playSprite(sprite, key) {
        var plain = cc.Sprite.prototype.setSpriteFrame;
        function start(name) { playFrame(sprite, seasonOf(name), function (next) { plain.call(sprite, next); }); }
        // The game may reuse the sprite for another frame, for example after "Đổi khung".
        sprite.setSpriteFrame = function (next) {
            stopFrame(this);
            plain.call(this, next);
            start(next);
        };
        start(key);
    }

    function followMenu(button) {
        var last = null;
        function refresh() {
            if (!isFrame(gamePlayer.icon)) { last = null; return; }
            var image = button.getNormalImage();
            if (!image || image === last) return;
            last = image;
            playSprite(image, 'item_' + frameOf(gamePlayer.icon) + '.png');
        }
        refresh();
        button.schedule(refresh, 0.15);
    }

    // Avatars with a season frame built since the list was last emptied; ranking rows use it to find theirs.
    var builtAvatars = [];
    function installMovingFrames() {
        var initImage = NumUnit.initImage;
        NumUnit.initImage = function (x, y, key, parent) {
            if (seasonOf(key)) prepareFrame(seasonOf(key));
            var sprite = initImage.apply(this, arguments);
            var profile = x === 120 && parent && y === parent.height - 70 && /^#item_\d+\.png$/.test(key);
            if (sprite && (seasonOf(key) || profile)) playSprite(sprite, key);
            return sprite;
        };
        var initImageTwo = NumUnit.initImageTwo;
        NumUnit.initImageTwo = function (x, y, portrait, frame) {
            if (seasonOf(frame)) prepareFrame(seasonOf(frame));
            var top = seasonOf(frame) ? cc.Sprite.create(frame) : null;
            if (!top) return initImageTwo.apply(this, arguments);
            var args = Array.prototype.slice.call(arguments);
            args[3] = top;
            var avatar = initImageTwo.apply(this, args);
            playSprite(top, frame);
            builtAvatars.push(avatar);
            return avatar;
        };
        var initButtonUI = NumUnit.initButtonUI;
        NumUnit.initButtonUI = function (key) {
            if (seasonOf(key)) prepareFrame(seasonOf(key));
            var button = initButtonUI.apply(this, arguments);
            if (button && seasonOf(key)) playFrame(button, seasonOf(key), function (next) {
                button.loadTextureNormal(next, ccui.Widget.PLIST_TEXTURE);
            });
            return button;
        };
    }

    install();
    installMovingFrames();
    cc.ss1FollowMenu = followMenu;
    return {followMenu: followMenu, chatFrame: chatFrame, chatTitle: chatTitle, rankTitle: rankTitle, animate: animate, isFrame: isFrame, renderChatStyle: renderChatStyle};
})();

if (typeof ChatContentItemRender !== "undefined") ChatContentItemRender.prototype.init_bg = function() {
        var decorated = SS1Decorations.renderChatStyle(this, this.height);
        var line = NumUnit.initImage(0, -this.height/2, ChatRes.chat_line, this, 1);
        line.scaleX = this.width/line.width;
        if (decorated) line.setVisible(false);
        line.setColor(cc.color(30, 42, 58));
        line.setOpacity(100);

        // Điểm nhấn màu kênh nhỏ ở mép trái
        var chIndicator = NumUnit.initImage(-this.width/2 + 8, 4, ChatRes.chat_line, this, 2);
        chIndicator.setScaleX(3 / chIndicator.width);
        chIndicator.setScaleY(32 / chIndicator.height);
        chIndicator.setColor(cc.color(0, 225, 240));

        // Avatar compact 48px + khung mảnh
        var icon_id = this._obj["player_icon"] > 0 ? this._obj["player_icon"] : 10010;
        var headImg = NumUnit.initImage(-this.width/2 + 55, 4, gamePlayer.getIcon(icon_id), this);
        headImg.scale = 0.52;

        var frame = gamePlayer.getFrame(icon_id);
        var btn = NumUnit.initButtonUI(frame, frame, this.heroMessagePopup, this);
        btn.setPosition(headImg.x, headImg.y);
        this.addChild(btn);
        btn.setScale(0.52);
        SS1Decorations.chatFrame(this, btn, icon_id, 94);

        // Tên vàng nhạt không dùng đĩa tên thô dày
        var pName = (this._obj.player_name && this._obj.player_name !== "") ? this._obj.player_name : LANSTR.nonameteam;
        var nameLabel = NumUnit.initLabel(-this.width/2 + 115, headImg.y + 16, this, 22, pName, gameColor.gold, null, 0, 0, 0, 0.5);

        var titleRight = this.width / 2 - 86;
        var maxNameWidth = titleRight - nameLabel.x - (Number(this._obj.player_title_id) > 0 ? 172 : 0);
        if (nameLabel.width > maxNameWidth) nameLabel.setScaleX(maxNameWidth / nameLabel.width);
        var nameEnd = nameLabel.x + nameLabel.width * nameLabel.getScaleX();
        SS1Decorations.chatTitle(this, nameEnd, titleRight, nameLabel.y);
        
        // Thời gian gửi
        var myDate = new Date(this._obj.create_time*1000);
        var h = myDate.getHours();
        var m = myDate.getMinutes();
        var show_time = (h > 9 ? h : ("0" + h)) + ":" + (m > 9 ? m : ("0" + m));
        var timeTxt = NumUnit.initLabel(this.width/2 - 75, nameLabel.y, this, 18, show_time, cc.color(120, 140, 165), null, 0, 0, 0, 0.5);
    };

if (typeof ChatPrivateContentItemRender !== "undefined") ChatPrivateContentItemRender.prototype.init_bg = function () {
        if (!this._obj || this._obj.send_to == 0 || this._obj.send_to == -1) {
            this.setVisible(false);
            return;
        }

        var decorated = SS1Decorations.renderChatStyle(this, 102);
        var line = NumUnit.initImage(0, -this.height/2, ChatRes.chat_line, this, 1);
        line.scaleX = this.width/line.width;
        if (decorated) line.setVisible(false);

        if(this._obj.send_to != gamePlayer.id)  // 私聊别人 (Mình gửi cho người khác)
        {
            var sendToTxt = NumUnit.initLabel(-this.width/2 + 30, 30, this, 20, LANSTR.ChatPrivateContentItemRender_sendToTxt, gameColor.gold, null, 0, 0, 0, 0.5);
            var toNameStr = this._obj.send_to_name || (this._obj.send_to ? ("ID: " + this._obj.send_to) : "");
            this._name = NumUnit.initLabel(sendToTxt.x + sendToTxt.width + 10, sendToTxt.y, this, 22, toNameStr, gameColor.gold, null, 0, 0, 0, 0.5);

            SS1Decorations.chatTitle(this, this._name.x + this._name.width, this.width / 2 - 112, 30);
            var myDate = new Date(this._obj.create_time*1000);
            var h = myDate.getHours();
            var m = myDate.getMinutes();
            var show_time = (h > 9 ? h : ("0" + h)) + ":" + (m > 9 ? m : ("0" + m));
            var timeTxt = NumUnit.initLabel(this.width/2 - 100, sendToTxt.y, this, 22, show_time, gameColor.gold, null, 0, 0, 0, 0.5);
        }
        else    // 别人私聊自己 (Người khác gửi cho mình)
        {
            var icon_id = this._obj.player_icon > 0 ? this._obj.player_icon : 1010020;
            var headImg = NumUnit.initImage(-this.width/2 + 50, 0, gamePlayer.getIcon(icon_id), this);
            headImg.scale = 0.6;

            var frame = gamePlayer.getFrame(icon_id);
            var btn = NumUnit.initButtonUI(frame, frame, this.heroMessagePopup, this);
            btn.setPosition(headImg.x, headImg.y);
            this.addChild(btn);
            btn.setScale(0.6);
            SS1Decorations.chatFrame(this, btn, icon_id, 108);

            this._name = NumUnit.initLabel(headImg.x + 66, headImg.y + 30, this, 22, this._obj.player_name || LANSTR.nonameteam, gameColor.gold, null, 0, 0, 0, 0.5);

            var nameEnd = SS1Decorations.chatTitle(this, this._name.x + this._name.width, this.width / 2 - 185, this._name.y);
            var speaktoTxt = NumUnit.initLabel(nameEnd + 10, headImg.y + 30, this, 20, LANSTR.ChatPrivateContentItemRender_speaktoTxt, gameColor.gold, null, 0, 0, 0, 0.5);

            var myDate = new Date(this._obj.create_time*1000);
            var h = myDate.getHours();
            var m = myDate.getMinutes();
            var show_time = (h > 9 ? h : ("0" + h)) + ":" + (m > 9 ? m : ("0" + m));
            var timeTxt = NumUnit.initLabel(this.width/2 - 100, this._name.y, this, 22, show_time, gameColor.gold, null, 0, 0, 0, 0.5);
        }
    };
})();


// Xu Cược is a read-only item view of the tournament wallet.
(function () {
    if (typeof BagMainLayer === "undefined" || typeof BagItemPopup === "undefined" || typeof Player === "undefined") return;
    var itemId = 98105;
    var art = "res/luan_vo/xu-cuoc.png";
    function coinArt(parent, x, y, size, z) {
        var image = cc.Sprite.create(art);
        if (!image) return;
        image.setPosition(x,y);
        image.setScale(size / image.width);
        parent.addChild(image,z);
    }

    var updateItem = Player.prototype.updateItem;
    Player.prototype.updateItem = function (data) {
        if (data && data.item_id === itemId) {
            if (!Config.item[itemId]) {
                var coin = new ConfigItem();
                coin.id = itemId;
                coin.name = "Xu Cược";
                coin.icon_id = "1004";
                coin.item_type = ITEMTYPE_MOPUP;
                coin.quality = 3;
                Config.item[itemId] = coin;
            }
            if (!data.amount && !this.items.some(function (item) {return item.id === itemId;})) return;
        }
        return updateItem.apply(this,arguments);
    };

    var initBagLayer = BagMainLayer.prototype.initLayer;
    BagMainLayer.prototype.initLayer = function () {
        var result = initBagLayer.apply(this,arguments);
        Netty.shared().sendPackage("TournamentBetWallet",[]);
        return result;
    };

    var drawBag = BagMainLayer.prototype.init_data;
    BagMainLayer.prototype.init_data = function () {
        var result = drawBag.apply(this,arguments);
        var index = this._now_all.findIndex(function (item) {return item.id === itemId;});
        if (index < 0 || !this._scrollView) return result;
        var nodes = this._scrollView.getInnerContainer().getChildren();
        var btn = nodes.filter(function (node) { return node instanceof ccui.Button && node.tag === index; })[0];
        if (btn) {
            var renderer = btn.getVirtualRenderer();
            if (renderer) renderer.setVisible(false);
            coinArt(btn,btn.width/2,btn.height/2,Math.min(btn.width,btn.height),3);
        }
        return result;
    };

    var drawDetails = BagItemPopup.prototype.init_bg;
    BagItemPopup.prototype.init_bg = function (obj) {
        if (!obj || obj.id !== itemId) return drawDetails.apply(this,arguments);
        this._obj = obj;
        var panel = this._bg = NumUnit.initImage(0,0,resPlist.board_explain,this);
        var x = panel.width/2 - 110, y = panel.height-80;
        coinArt(panel,x,y,93,1);
        NumUnit.initImage(x,y,"#item_frame_" + obj.config.quality + ".png",panel,2);
        var name = NumUnit.initLabel(panel.width/2+50,panel.height-60,panel,27,obj.config.name,cc.color.WHITE);
        NumUnit.initImage(name.x,name.y-50,resPlist.name_floor_1,panel);
        var quantity = this._ownTxt = NumUnit.initLabel(name.x+10,name.y-50,panel,26,"",cc.color.YELLOW);
        function amount(value) { quantity.setString("Có " + String(value).replace(/\B(?=(\d{3})+(?!\d))/g,".") + " xu"); }
        amount(obj.amount);
        NumUnit.initLabel(28,panel.height-174,panel,22,"Dùng để dự đoán kết quả trong Luận Võ.",gameColor.gold,
            null,panel.width-56,0,0,1);
        EventDispatcher.shared().addListener(EventConst.updateBagItemAmount,function(cmd,data) {
            if (data.item_id === itemId) amount(data.amount);
        },Delgate.delgate_BagItem);
    };
})();

// Shinobi wardrobe and exchange - begin
(function () {
    "use strict";

    var character = "res/character/";
    function assetPaths(model) {
        return [character + "skeleton_" + model + ".json",
            character + "texture_" + model + ".json", character + "texture_" + model + ".png"];
    }
    function castModel(model) {
        return typeof model === "string" && /^skin_[a-z0-9_]+$/.test(model) && assetPaths(model).every(function (file) {
            return !cc.sys.isNative || jsb.fileUtils.isFileExist(file);
        }) ? model : "";
    }
    function newArmature(model) {
        return DragonBonesNode.create("skeleton_" + model, "texture_" + model, "character_" + model);
    }
    function updateLook(hero, payload) {
        if (payload.skins === undefined) return;
        hero.shinobiSkin = { model: payload.skin_model };
    }
    function applyLook(hero, data) {
        updateLook(hero, { skins: data.slots, skin_model: data.model });
    }
    function getLook(hero) {
        return hero.shinobiSkin || (hero.link && hero.link.shinobiSkin) || {};
    }

    function cancel(owner) {
        var pending = owner.shinobiSkinRequest;
        if (!pending) return;
        owner.shinobiSkinRequest = null;
        owner.unschedule(pending.timeout);
        EventDispatcher.shared().removeListenerByDelgate(pending, pending.command);
    }
    function request(owner, command, args, onData) {
        if (owner.shinobiSkinRequest) return;
        var pending = { command: command, timeout: function () {
            cancel(owner);
            NumUnit.prompts("Chưa có phản hồi. Mở lại mục Skin để thử lại.");
        } };
        owner.shinobiSkinRequest = pending;
        EventDispatcher.shared().addListener(command, function (cmd, packet) {
            if (owner.shinobiSkinRequest !== pending) return;
            cancel(owner);
            if (packet.error) return NumUnit.prompts(packet.error.msg || "Không thể tải Skin.");
            if (packet.data) onData(packet.data);
        }, pending);
        owner.scheduleOnce(pending.timeout, 12);
        try {
            Netty.shared().sendPackage(command, args);
        } catch (error) {
            cancel(owner);
            NumUnit.prompts("Không thể kết nối.");
        }
    }

    function wardrobeFrame(asset) {
        var name = "shinobi_wardrobe_" + asset + ".png";
        if (!cc.spriteFrameCache.getSpriteFrame(name)) {
            var texture = cc.textureCache.addImage("res/nr_tool/" + asset + ".png");
            if (!texture) return null;
            var size = texture.getContentSize();
            cc.spriteFrameCache.addSpriteFrame(new cc.SpriteFrame(texture, cc.rect(0, 0, size.width, size.height)), name);
        }
        return "#" + name;
    }
    function wardrobeArt(parent, asset, width, height, z) {
        var frame = wardrobeFrame(asset);
        if (!frame) return;
        var sprite = NumUnit.initImage(width / 2, height / 2, frame, parent, z);
        if (!sprite || !sprite.width || !sprite.height) return;
        sprite.setScaleX(width / sprite.width);
        sprite.setScaleY(height / sprite.height);
    }
    function button(parent, x, y, title, onClick, scale, gold) {
        var item = new cc.MenuItemImage(gold ? UiRes.button_middle_up : UiRes.button_small_blue_up,
            gold ? UiRes.button_middle_down : UiRes.button_small_blue_down, onClick);
        item.setScale(scale || 1);
        NumUnit.initLabelYellow(item.width / 2, item.height / 2, item, gold ? 27 : 20, title);
        var menu = cc.Menu.create(item);
        menu.setPosition(x, y);
        parent.addChild(menu, 4);
    }

    function open(profile, data) {
        if (profile.shinobiSkinPanel) return;
        var width = Math.min(900, WINSIZE.width * 0.92);
        var height = Math.min(580, WINSIZE.height * 0.94);
        var layer = new cc.LayerColor(cc.color(9, 35, 59, 255), width, height);
        var page = 0;
        var revision = 0;
        var previews = [];
        var cover = new cc.LayerColor(cc.color(0, 0, 0, 166), WINSIZE.width, WINSIZE.height);
        layer.setPosition((WINSIZE.width - width) / 2, (WINSIZE.height - height) / 2);
        cover.addChild(layer);
        cc.eventManager.addListener({
            event: cc.EventListener.TOUCH_ONE_BY_ONE,
            swallowTouches: true,
            onTouchBegan: function () { return true; }
        }, cover);
        profile.shinobiSkinPanel = cover;
        cover.onExit = function () {
            revision++;
            disposePreviews();
            cancel(layer);
            profile.shinobiSkinPanel = null;
            cc.LayerColor.prototype.onExit.call(this);
        };
        profile.addChild(cover, 50);

        function disposePreviews() {
            previews.forEach(function (model) { juggler.remove(model); });
            previews = [];
        }
        function pane(parent, x, y, w, h, color) {
            var node = new cc.LayerColor(color, w, h);
            node.setPosition(x, y);
            parent.addChild(node);
            return node;
        }
        function previewModel(itemId) {
            var base = Hero.getHeroAwakenIconId(profile._hero);
            var selected = data.items.filter(function (item) { return item.item_id === itemId; })[0];
            var match = selected && /\/icon_(skin_[a-z0-9_]+)\.png$/.exec(selected.icon_asset);
            if (!match) return base;
            var model = match[1];
            if (Number(base) === Number(data.hero_id) + 1) {
                var upgraded = model.replace("skin_" + data.hero_id + "_", "skin_" + base + "_");
                if (castModel(upgraded)) return upgraded;
            }
            return castModel(model) || base;
        }
        function drawPreview(card, itemId) {
            var model = previewModel(itemId);
            var assets = assetPaths(model);
            var current = revision;
            cc.loader.load(assets, function (error) {
                if (error || current !== revision) return;
                var node = newArmature(model);
                if (!node) return;
                previews.push(node);
                node.setPosition(card.width / 2, Math.min(70, card.height * 0.205));
                node.setScale(Math.min(1.15, card.width / 206, card.height / 285));
                card.addChild(node, 3);
                node.gotoAndPlay("wait");
                juggler.add(node);
            });
        }
        function equip(slot, itemId) {
            request(layer, "SetNinjaSkin", [data.hero_id, slot, itemId, data.slots[slot] || 0], function (updated) {
                if (!profile._hero || Number(profile._hero.id) !== Number(updated.hero_id)) {
                    cover.removeFromParent(true);
                    return;
                }
                data = updated;
                applyLook(profile._hero, updated);
                var live = profile._heros && profile._heros[profile._index];
                if (live && Number(live.id) === Number(updated.hero_id)) applyLook(live.link || live, updated);
                profile.addArmatureHero(profile._hero);
                render();
            });
        }
        function render() {
            revision++;
            disposePreviews();
            layer.removeAllChildren(true);
            wardrobeArt(layer, "skin_panel", width, height, 0);
            var header = NumUnit.initLabelYellow(width / 2, height - 22, layer, 27, "Trang phục");
            var name = NumUnit.initLabelYellow(width / 2, height - 78, layer, 22, profile._hero.config.name);
            if (header) header.setLocalZOrder(3);
            if (name) name.setLocalZOrder(3);
            var close = new cc.MenuItemImage(UiRes.button_close_up, UiRes.button_close_down,
                function () { cover.removeFromParent(true); });
            var menu = cc.Menu.create(close);
            menu.setPosition(width - 19, height - 19);
            layer.addChild(menu, 5);

            var slot = "outfit";
            var items = [{ item_id: 0, name: "Mặc định" }].concat(data.items.filter(function (item) { return item.slot === slot; }));
            var cards = items.slice(page * 3, page * 3 + 3);
            var gap = 30;
            var cardWidth = Math.min(230, Math.floor((width - 35 - 2 * gap) / 3));
            var cardHeight = Math.min(345, Math.floor(height - 220));
            var cardY = height - 116 - cardHeight;
            var origin = (width - cards.length * cardWidth - (cards.length - 1) * gap) / 2;
            cards.forEach(function (item, index) {
                var active = item.item_id === (data.slots[slot] || 0);
                var x = origin + index * (cardWidth + gap);
                var card = pane(layer, x, cardY, cardWidth, cardHeight, cc.color(13, 49, 80, 255));
                wardrobeArt(card, active ? "skin_card_sel" : "skin_card", cardWidth, cardHeight, 0);
                var label = NumUnit.initLabelYellow(card.width / 2, card.height * 0.84, card, 20, item.name);
                if (label) {
                    label.setLocalZOrder(4);
                    if (label.width > card.width * 0.74) label.setScale(card.width * 0.74 / label.width);
                }
                drawPreview(card, item.item_id);
                if (item.locked) {
                    if (cc.spriteFrameCache.getSpriteFrame("lock.png")) {
                        var lock = NumUnit.initImage(card.width / 2 - 31, 29, "#lock.png", card, 4);
                        if (lock) lock.setScale(0.72);
                    }
                    NumUnit.initLabelYellow(x + cardWidth / 2, cardY - 27, layer, 21, "Chưa mở khóa");
                } else if (!active) {
                    button(layer, x + cardWidth / 2, cardY - 27, item.item_id ? "Mặc" : "Tháo",
                        function () { equip(slot, item.item_id); }, 0.77, true);
                }
            });
            if (page > 0) button(layer, 53, 44, "Trước", function () { page--; render(); }, 0.70);
            if ((page + 1) * 3 < items.length) button(layer, width - 55, 44, "Sau", function () { page++; render(); }, 0.70);
        }
        render();
    }


    function install() {
        if (typeof PartnerMain === "undefined" || typeof Hero === "undefined") return false;
        var profile = PartnerMain.prototype;
        if (profile.shinobiSkinInstalled) return true;
        profile.shinobiSkinInstalled = true;

        ["initUpdate", "update"].forEach(function (name) {
            var original = Hero.prototype[name];
            if (!original) return;
            Hero.prototype[name] = function (data) {
                if (data) updateLook(this, data);
                return original.apply(this, arguments);
            };
        });
        var unzip = Hero.prototype.getUnzipObj;
        Hero.prototype.getUnzipObj = function () {
            var hero = unzip.apply(this, arguments);
            if (hero && this.shinobiSkin) hero.shinobiSkin = this.shinobiSkin;
            return hero;
        };

        var init = profile.initBg;
        profile.initBg = function () {
            var result = init.apply(this, arguments);
            var self = this;
            if (typeof LocalNinjaSkin === "undefined") {
                var openWardrobe = function () {
                    var hero = self._hero;
                    if (!hero || hero.status !== Hero.HERO_HAD) return;
                    var id = Number(hero.id);
                    request(self, "NinjaSkinInfo", [id], function (data) {
                        if (!self._hero || Number(self._hero.id) !== id) return;
                        applyLook(self._hero, data);
                        open(self, data);
                    });
                };
                var frame = wardrobeFrame("btn_skin") || wardrobeFrame("skin_page");
                if (frame) {
                    var entry = NumUnit.initButtonUI(frame, frame, openWardrobe, self);
                    entry.setScale(0.9);
                    entry.setPosition(10, this.bg.height / 2 - 160);
                    this.bg.addChild(entry, 5);
                } else {
                    button(this.bg, 62, this.bg.height - 56, "Skin", openWardrobe, 0.85);
                }
            }
            return result;
        };

        var draw = profile.addArmatureHero;
        profile.addArmatureHero = function (hero) {
            var nextModel = castModel(getLook(hero).model);
            if (!nextModel) return draw.apply(this, arguments);
            var originalModel = Hero.getHeroAwakenIconId;
            Hero.getHeroAwakenIconId = function (current) {
                return current === hero ? nextModel : originalModel.apply(this, arguments);
            };
            try {
                return draw.apply(this, arguments);
            } finally {
                Hero.getHeroAwakenIconId = originalModel;
            }
        };

        var exit = profile.onExit;
        profile.onExit = function () {
            cancel(this);
            return exit.apply(this, arguments);
        };
        return true;
    }

    if (!install() && typeof cc !== "undefined" && cc.eventManager && cc.Director) {
        var listener = cc.eventManager.addCustomListener(cc.Director.EVENT_AFTER_UPDATE, function () {
            if (install()) cc.eventManager.removeListener(listener);
        });
    }
}());

(function () {
    "use strict";
    if (typeof Netty === "undefined" || typeof Activity === "undefined") return;
    var definitions = {
        98105: ["Xu Cược", "res/luan_vo/xu-cuoc.png"],

        619560: ["Hắc Zetsu Lục Đạo", "res/character/icon_skin_10560_six_paths.png"],
        619650: ["Rin Giáng Sinh", "res/character/icon_skin_10650_christmas.png"],
        619710: ["Toneri Tuyết Rơi", "res/character/icon_skin_10710_snowfall.png"],
        619790: ["Tsunade Trẻ Giáng Sinh", "res/character/icon_skin_10790_christmas.png"],
        619960: ["Naruto Hokage Lễ Cưới", "res/character/icon_skin_10960_wedding.png"],


    };
    var sendPackage = Netty.prototype.sendPackage;
    Netty.prototype.sendPackage = function (command, args) {
        if (command === "ReceivedEventAward" && Array.isArray(args) && ([15836006, 15836007].indexOf(Number(args[1])) >= 0 || (Number(args[1])>=15836300 && Number(args[1])<=15836313))) {
            if (args.length > 3) return sendPackage.apply(this, arguments);
            var request = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) +
                "-" + Math.random().toString(36).slice(2);
            return sendPackage.call(this, command, [args[0], args[1], args[2] == null ? 1 : args[2], request]);
        }
        if (command !== "GetAllEvents") return sendPackage.apply(this, arguments);
        Object.keys(definitions).forEach(function (id) {
            if (Config.item[id]) return;
            var item = new ConfigItem();
            item.id = Number(id);
            item.name = definitions[id][0];
            item.item_type = ITEMTYPE_MOPUP;
            item.icon_id = "4001";
            item.quality = 3;
            Config.item[id] = item;
        });
        return sendPackage.call(this, command, (args || []).concat("skin_exchange_v1", "coin_exchange_v1"));
    };
    function itemArt(data) {
        var definition = data && data.type === ActiveItem.TYPE_ITEM && definitions[data.item_id];
        var asset = definition && definition[1];
        return asset && (!cc.sys.isNative || jsb.fileUtils.isFileExist(asset)) ? asset : "";
    }
    var itemCtor = ActiveItem.prototype.ctor;
    ActiveItem.prototype.ctor = function (data) {
        var asset = itemArt(data);
        if (!asset) return itemCtor.apply(this, arguments);
        var itemImage = "#item_" + Config.item[data.item_id].icon_id + ".jpg";
        var nativeImage = NumUnit.initImageTwo;
        NumUnit.initImageTwo = function (x, y, image, frame, parent) {
            if (image === itemImage) {
                var bg = NumUnit.initImage(x, y, frame, parent);
                if (bg) {
                    var icon = NumUnit.initImage(bg.width / 2, bg.height / 2, asset, bg, 2);
                    if (icon) icon.setScale(0.75 * Math.min(bg.width, bg.height) / Math.max(icon.width, icon.height));
                    return bg;
                }
            }
            return nativeImage.apply(this, arguments);
        };
        try {
            return itemCtor.apply(this, arguments);
        } finally {
            NumUnit.initImageTwo = nativeImage;
        }
    };
    if (typeof ActivityItemRender !== "undefined") {
        var skinReward = function (data) {
            if (!data || (data.kind !== 80360 && data.kind !== 80361)) return null;
            var id = data.items && data.items[0] && data.items[0].item_id;
            return id >= 619000 ? definitions[id] : null;
        };
        var initRow = ActivityItemRender.prototype.init_bg;
        ActivityItemRender.prototype.init_bg = function () {
            var data = this._data;
            var skin = skinReward(data);
            if (!skin) return initRow.apply(this, arguments);
            var text = data.intro;
            data.intro = skin[0];
            try {
                initRow.apply(this, arguments);
            } finally {
                data.intro = text;
            }
            NumUnit.initLabelYellow(-230, -19, this, 17, "3.600 Xu Cược");
        };
        var receive = ActivityItemRender.prototype.toGetReward;
        ActivityItemRender.prototype.toGetReward = function () {
            var data = this._data;
            if (skinReward(data) && !data.items_count.every(Activity.getProcess)) {
                NumUnit.prompts("Cần 3.600 Xu Cược Luận Võ.");
                return;
            }
            return receive.apply(this, arguments);
        };
    }
    if (typeof ActiveView !== "undefined" && ActiveView.prototype._getGroupsByLabel) {
        var getGroups = ActiveView.prototype._getGroupsByLabel;
        ActiveView.prototype._getGroupsByLabel = function () {
            var groups = this._activitys || [];
            for (var i = 0; i < groups.length; i++) {
                var entries = groups[i];
                if (entries.kind !== 80361 || !entries.length || entries[0].id === 15836006) continue;
                entries.sort(function (a, b) {
                    var first = a.id === 15836006 ? 0 : a.id === 15836007 ? 1 : 2;
                    var second = b.id === 15836006 ? 0 : b.id === 15836007 ? 1 : 2;
                    return first - second || a.id - b.id;
                });
            }
            return getGroups.apply(this, arguments);
        };
    }
    var getImage = Activity.getImage;
    Activity.getImage = function (data, x, y, parent) {
        var result = getImage.apply(this, arguments);
        var definition = data && data.type === ActiveItem.TYPE_ITEM && definitions[data.item_id];
        if (result && definition && definition[1] &&
            (!cc.sys.isNative || jsb.fileUtils.isFileExist(definition[1]))) {
            var icon = NumUnit.initImage(result.width / 2, result.height / 2, definition[1], result, 2);
            if (icon) icon.setScale(0.74 * Math.min(result.width, result.height) / Math.max(icon.width, icon.height));
        }
        return result;
    };
}());
// Shinobi wardrobe and exchange - end

// Shinobi battle outfits - begin
(function () {
    "use strict";

    var outfits = {
        619560: [10560, "six_paths", true],
        619650: [10650, "christmas", true],
        619710: [10710, "snowfall", true],
        619790: [10790, "christmas", false],
        619960: [10960, "wedding", true]
    };
    var snowEffects = { 30712: 39712, 30713: 39713, 30714: 39714 };
    var snowIcons = { 20711: 920711, 20712: 920712, 20713: 920713,
        20714: 920714, 20715: 920715, 40711: 940711, 40712: 940712 };
    var effectFields = ["fly_effect_id", "hurt_id_1", "hurt_id_2", "caster_effect_id"];

    function heroId(hero) {
        return Number(hero && (hero.config && hero.config.id || hero.id));
    }

    function model(hero) {
        var look = hero && (hero.shinobiSkin || (hero.link && hero.link.shinobiSkin));
        var name = look && look.model;
        if (typeof name !== "string" || !/^skin_[a-z0-9_]+$/.test(name)) return "";
        return !cc.sys.isNative || assets(name).every(function (file) {
            return jsb.fileUtils.isFileExist(file);
        }) ? name : "";
    }

    function assets(name) {
        return ["res/character/skeleton_" + name + ".json",
            "res/character/texture_" + name + ".json", "res/character/texture_" + name + ".png"];
    }

    function withBattleModel(fn, owner, args) {
        var original = Hero.getHeroAwakenIconId;
        Hero.getHeroAwakenIconId = function (hero) {
            return model(hero) || original.apply(this, arguments);
        };
        try {
            return fn.apply(owner, args);
        } finally {
            Hero.getHeroAwakenIconId = original;
        }
    }

    function snowy(hero) {
        return heroId(hero) === 10710 && /^skin_1071[01]_snowfall$/.test(model(hero));
    }

    function substitute(row, fields) {
        if (!row) return row;
        var copy;
        fields.forEach(function (field) {
            var replacement = snowEffects[row[field]];
            if (!replacement || (cc.sys.isNative && !assets("effect_" + replacement).every(function (file) {
                return jsb.fileUtils.isFileExist(file);
            }))) return;
            if (!copy) copy = Object.create(row);
            copy[field] = replacement;
        });
        return copy || row;
    }

    function wrapEffects(manager, name, identify) {
        var original = manager[name];
        if (!original) return;
        manager[name] = function (key, time, unit, action) {
            var caster = identify.call(this, unit, action);
            var character = caster && this.getCharacterById(caster.id);
            var previous = this.shinobiSnowEffect;
            this.shinobiSnowEffect = snowy(caster && caster.hero || character && character.data.hero);
            try {
                return original.apply(this, arguments);
            } finally {
                this.shinobiSnowEffect = previous;
            }
        };
    }

    function installEffects(manager) {
        var createPlayers = manager.createPlayer;
        manager.createPlayer = function () {
            this.shinobiCastTargets = Object.create(null);
            return createPlayers.apply(this, arguments);
        };
        var onCast = manager.onCastHandler;
        manager.onCastHandler = function (key, time, caster, action) {
            var id = action && action.skill && action.skill.config.id;
            if (id && caster && this.shinobiCastTargets) {
                var castTargets = this.shinobiCastTargets;
                [action.target].concat(action.appendTargets || []).forEach(function (target) {
                    if (target) castTargets[id + "/" + target.id] = caster;
                });
            }
            return onCast.apply(this, arguments);
        };
        function castOwner(unit, action) {
            return action && action.actor || unit;
        }
        function targetOwner(unit, action) {
            if (!unit || !action) return null;
            var skill = action.skill || action;
            return action.actor || skill.shinobiCaster ||
                (skill.config && this.shinobiCastTargets && this.shinobiCastTargets[skill.config.id + "/" + unit.id]);
        }
        ["onCastHandler", "onStoreEnergyStart", "onGuideSkillBeginHandler", "onActionJumpHandler"].forEach(function (name) {
            wrapEffects(manager, name, castOwner);
        });
        ["onHurtHandler", "onBuffStartHandler"].forEach(function (name) {
            wrapEffects(manager, name, targetOwner);
        });
        [["getSkillEffectInfo", effectFields], ["getBuffEffectInfo", ["effect_id"]]].forEach(function (entry) {
            var original = manager[entry[0]];
            manager[entry[0]] = function () {
                var result = original.apply(this, arguments);
                return this.shinobiSnowEffect ? substitute(result, entry[1]) : result;
            };
        });
    }

    function iconFrame(imgId) {
        if (!imgId) return "";
        var frame = "shinobi_skin_skill_" + imgId + ".png";
        if (cc.spriteFrameCache.getSpriteFrame(frame)) return "#" + frame;
        var file = "res/nr_hero/skill_" + imgId + ".png";
        if (cc.sys.isNative && !jsb.fileUtils.isFileExist(file)) return "";
        var texture = cc.textureCache.addImage(file);
        if (!texture) return "";
        var size = texture.getContentSize();
        cc.spriteFrameCache.addSpriteFrame(new cc.SpriteFrame(texture, cc.rect(0, 0, size.width, size.height)), frame);
        return "#" + frame;
    }

    function installIcons(Card) {
        var ctor = Card.prototype.ctor;
        Card.prototype.ctor = function (skill, hero) {
            if (!snowy(hero)) return ctor.apply(this, arguments);
            var frame = iconFrame(snowIcons[skill.config.img_id]);
            if (!frame) return ctor.apply(this, arguments);
            var init = NumUnit.initImage;
            var originalFrame = "#skill_" + skill.config.img_id + ".jpg";
            NumUnit.initImage = function (x, y, asset) {
                if (asset !== originalFrame) return init.apply(this, arguments);
                var args = Array.prototype.slice.call(arguments);
                args[2] = frame;
                return init.apply(this, args);
            };
            try {
                return ctor.apply(this, arguments);
            } finally {
                NumUnit.initImage = init;
            }
        };
    }

    function install() {
        if (typeof Hero === "undefined" || typeof NumUnit === "undefined" ||
            typeof BattleModle === "undefined" || typeof BaseCharacter === "undefined" ||
            typeof FightDataManager === "undefined" || typeof SkillItem === "undefined" ||
            typeof SkillItemTF === "undefined" || typeof PartnerMain === "undefined" ||
            !PartnerMain.prototype.shinobiSkinInstalled) return false;

        var clone = Hero.prototype.dataClone;
        Hero.prototype.dataClone = function (data) {
            var result = clone.apply(this, arguments);
            this.shinobiSkin = data.shinobiSkin;
            return result;
        };
        var copyHero = Hero.prototype.clone;
        Hero.prototype.clone = function () {
            var hero = copyHero.apply(this, arguments);
            hero.shinobiSkin = this.shinobiSkin;
            return hero;
        };
        var decodeModel = BattleModle.getModleFromString;
        BattleModle.getModleFromString = function (data) {
            var last = data[data.length - 1];
            var prefix = "shinobi-outfit:";
            if (typeof last !== "string" || last.indexOf(prefix) !== 0)
                return decodeModel.apply(this, arguments);
            var battle = decodeModel.call(this, data.slice(0, -1));
            var worn;
            try {
                worn = JSON.parse(decodeURIComponent(last.slice(prefix.length)));
            } catch (error) {
                return battle;
            }
            if (!worn || typeof worn !== "object") return battle;
            battle.attackGroup.concat(battle.defenceGroup).forEach(function (unit) {
                var outfit = outfits[worn[unit.id]];
                if (!outfit || outfit[0] !== heroId(unit.hero)) return;
                var id = outfit[0] + (unit.hero.has_awake && outfit[2] ? 1 : 0);
                unit.hero.shinobiSkin = { model: "skin_" + id + "_" + outfit[1] };
            });
            return battle;
        };
        var preload = NumUnit.prepareLoadingRes;
        NumUnit.prepareLoadingRes = function (battles) {
            var resources = withBattleModel(preload, this, arguments);
            var hasSnow = battles.some(function (battle) {
                return battle.attackGroup.concat(battle.defenceGroup).some(function (unit) {
                    return snowy(unit.hero);
                });
            });
            if (hasSnow) Object.keys(snowEffects).forEach(function (id) {
                var files = assets("effect_" + snowEffects[id]);
                if (!cc.sys.isNative || files.every(function (file) { return jsb.fileUtils.isFileExist(file); }))
                    resources = resources.concat(files);
            });
            return resources;
        };
        var createCharacter = BaseCharacter.create;
        BaseCharacter.create = function () {
            return withBattleModel(createCharacter, this, arguments);
        };
        installEffects(FightDataManager.prototype);
        installIcons(SkillItem);
        installIcons(SkillItemTF);
        return true;
    }

    if (!install()) {
        var listener = cc.eventManager.addCustomListener(cc.Director.EVENT_AFTER_UPDATE, function () {
            if (install()) cc.eventManager.removeListener(listener);
        });
    }
}());
// Shinobi battle outfits - end

// Shinobi tower auto - begin
try {
(function () {
    "use strict";
    if (typeof NOEndTowerView === "undefined" || typeof NoEndEmbattleView === "undefined" ||
        typeof FightLayer === "undefined" || typeof FightScene === "undefined" ||
        typeof FightEndView === "undefined" || typeof MainScene === "undefined") return;

    var run = null;
    var OPT_KEY = "shinobi_tower_auto_opts";

    function loadOpts() {
        var o = { speed3: false, autoSkill: false };
        try {
            var s = cc.sys.localStorage.getItem(OPT_KEY);
            if (s) { var v = JSON.parse(s); o.speed3 = !!v.speed3; o.autoSkill = !!v.autoSkill; }
        } catch (e) {}
        return o;
    }
    function saveOpts(o) {
        try { cc.sys.localStorage.setItem(OPT_KEY, JSON.stringify(o)); } catch (e) {}
    }

    // Bang chon truoc khi tu leo: [ ] Toc do x3, [ ] Tu dung chieu
    function optionsDialog(onStart) {
        var opts = loadOpts();
        var scene = cc.director.getRunningScene();
        var layer = new cc.LayerColor(cc.color(0, 0, 0, 170));
        var swallow = cc.EventListener.create({
            event: cc.EventListener.TOUCH_ONE_BY_ONE, swallowTouches: true,
            onTouchBegan: function () { return true; }
        });
        cc.eventManager.addListener(swallow, layer);
        var W = 560, H = 330;
        var box = new cc.LayerColor(cc.color(18, 32, 64, 240), W, H);
        box.setPosition((WINSIZE.width - W) / 2, (WINSIZE.height - H) / 2);
        layer.addChild(box);
        var title = new cc.LabelTTF("Tự leo tháp", "Arial", 34);
        title.setColor(cc.color(255, 214, 90));
        title.setPosition(W / 2, H - 42);
        box.addChild(title);
        function rowText(on, text) { return (on ? "[X]  " : "[  ]  ") + text; }
        function row(y, key, text) {
            var label = new cc.LabelTTF(rowText(opts[key], text), "Arial", 30);
            var item = new cc.MenuItemLabel(label, function () {
                opts[key] = !opts[key];
                label.setString(rowText(opts[key], text));
            });
            item.setAnchorPoint(cc.p(0, 0.5));
            item.setPosition(70, y);
            return item;
        }
        var r1 = row(H - 110, "speed3", "Tốc độ x3");
        var r2 = row(H - 170, "autoSkill", "Tự dùng chiêu");
        var ok = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, function () {
            saveOpts(opts);
            layer.removeFromParent();
            onStart({ speed3: opts.speed3, autoSkill: opts.autoSkill });
        });
        NumUnit.initLabelYellow(ok.width / 2, ok.height / 2, ok, 25, "Bắt đầu");
        ok.setPosition(W / 2 + 110, 55);
        var cancel = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, function () {
            layer.removeFromParent();
        });
        NumUnit.initLabelYellow(cancel.width / 2, cancel.height / 2, cancel, 25, "Hủy");
        cancel.setPosition(W / 2 - 110, 55);
        var menu = cc.Menu.create(r1, r2, ok, cancel);
        menu.setPosition(0, 0);
        box.addChild(menu);
        scene.addChild(layer, 300);
    }

    function button(owner, x, y, label, action) {
        var item = new cc.MenuItemImage(UiRes.button_middle_up, UiRes.button_middle_down, action, owner);
        NumUnit.initLabelYellow(item.width / 2, item.height / 2, item, 25, label);
        item.setPosition(x, y);
        var menu = cc.Menu.create(item);
        menu.setPosition(0, 0);
        owner.addChild(menu, 20);
        return menu;
    }

    function clearControl(current) {
        var control = current.control;
        current.control = null;
        current.controlOwner = null;
        if (control) control.removeFromParent();
    }

    function stop(message) {
        var current = run;
        run = null;
        if (!current) return;
        EventDispatcher.shared().removeListenerByDelgate(current, SVRCMD.BeforeNoEndTowerFight);
        clearControl(current);
        if (message) NumUnit.prompts(message);
    }

    function stopButton(current, owner, x, y) {
        clearControl(current);
        current.controlOwner = owner;
        current.control = button(owner, x, y, "Dừng tự leo", function () {
            if (run === current) stop();
        });
    }

    function watch(current, owner, phase, message) {
        owner.scheduleOnce(function () {
            if (run === current && current.phase === phase) stop(message);
        }, 30);
    }

    function fight(current, formation) {
        current.phase = "starting";
        current.formation = formation;
        if (formation._shinobiAutoStart) formation._shinobiAutoStart.setEnabled(false);
        var command = SVRCMD.BeforeNoEndTowerFight;
        EventDispatcher.shared().addListener(command, function (cmd, response) {
            EventDispatcher.shared().removeListenerByDelgate(current, cmd);
            if (run !== current || (!pkgReader.getPkgError(response) && response.data && response.data.sign)) return;
            if (formation._shinobiAutoStart) formation._shinobiAutoStart.setEnabled(true);
            stop("Tự leo đã dừng. Không thể bắt đầu trận.");
        }, current);
        watch(current, formation, "starting", "Tự leo đã dừng. Chờ vào trận quá lâu.");
        Loading.add();
        formation.requestBattle();
    }

    var formationProto = NoEndEmbattleView.prototype;
    var initFormation = formationProto.init_bg;
    formationProto.init_bg = function () {
        initFormation.apply(this, arguments);
        var formation = this;
        this._shinobiAutoStart = button(this, this.size.width - 130, 175, "Tự leo", function () {
            if (run) return;
            var heroes = formation.army_arr.map(function (unit) { return unit.hero.id; });
            if (!heroes.length) return NumUnit.prompts("Chọn đội hình để tự leo tháp.");
            optionsDialog(function (opts) {
                if (run) return;
                run = { difficulty: formation._difficult, floor: formation._layer + 1, heroes: heroes,
                    speed3: opts.speed3, autoSkill: opts.autoSkill };
                fight(run, formation);
            });
        });
    };

    function playFloor(current, view, floor) {
        if (run !== current) return;
        var progress = view._data;
        if (!progress || progress.layer !== floor - 1 || progress.status !== 0)
            return stop("Tự leo đã dừng vì tiến độ tháp đã thay đổi.");
        var chapter = view._startId + floor;
        if (!Config.chapter[chapter]) return stop("Đã vượt hết tầng của độ khó này.");
        if (!Config.chapter_npc[chapter] || !Config.chapter_npc[chapter][current.difficulty])
            return stop("Tự leo đã dừng. Thiếu dữ liệu tầng kế tiếp.");
        var formation = new NoEndEmbattleView(chapter, current.difficulty, floor - 1);
        view.addChild(formation, 3);
        var heroes = formation.army_arr.map(function (unit) { return unit.hero.id; });
        if (heroes.join(",") !== current.heroes.join(","))
            return stop("Đội hình cũ không hợp lệ ở tầng này. Hãy chọn lại đội hình.");
        current.floor = floor;
        fight(current, formation);
    }

    function claim(current, view) {
        if (run !== current) return;
        if (view._data.layer !== current.floor || view._data.status !== 1)
            return stop("Tự leo đã dừng vì tiến độ tháp đã thay đổi.");
        current.phase = "claiming";
        var box = view._showReward;
        if (box) box.setVisible(false);
        var command = SVRCMD.OpenNoEndTowerBox;
        var events = EventDispatcher.shared();
        var request = {};
        var timeout = function () {
            events.removeListenerByDelgate(request, command);
            if (box && box.getParent()) box.setVisible(true);
            if (run === current) stop("Chưa nhận được phản hồi mở rương. Hãy mở lại Tháp Vô Tận.");
        };
        events.addListener(command, function (cmd, response) {
            events.removeListenerByDelgate(request, cmd);
            view.unschedule(timeout);
            if (!view.getParent()) return;
            var data = response.data;
            if (pkgReader.getPkgError(response) || !data || data.status !== 0 ||
                data.difficulty !== current.difficulty || data.layer !== current.floor) {
                if (box && box.getParent()) box.setVisible(true);
                if (run === current) stop("Tự leo đã dừng. Không nhận được rương tầng.");
                return;
            }
            view._data = data;
            view._bopen = view._isshow = true;
            view.commitData();
            if (run === current) view.scheduleOnce(function () { playFloor(current, view, current.floor + 1); }, 1);
        }, request);
        view._shinobiBoxRequest = request;
        view.scheduleOnce(timeout, 20);
        Netty.shared().sendPackage(command, [current.difficulty]);
    }

    var towerProto = NOEndTowerView.prototype;
    var initTower = towerProto.initLayer;
    towerProto.initLayer = function () {
        initTower.apply(this, arguments);
        var current = run, view = this;
        if (!current || current.phase !== "returning" || this._difficult !== current.difficulty) return;
        current.phase = "ready";
        current.view = this;
        stopButton(current, this, this._bg.x + 220, this._upone_btn.y + 70);
        if (current.won) {
            this.scheduleOnce(function () { claim(current, view); }, 0.4);
        } else {
            this.scheduleOnce(function () { playFloor(current, view, current.floor); }, 1);
        }
    };
    var exitTower = towerProto.onExit;
    towerProto.onExit = function () {
        if (this._shinobiBoxRequest) EventDispatcher.shared().removeListenerByDelgate(this._shinobiBoxRequest);
        if (run && run.view === this) {
            if (run.phase !== "starting") stop();
            else if (run.controlOwner === this) clearControl(run);
        }
        return exitTower.apply(this, arguments);
    };

    ["goWujinTower", "goWujinTowerEX"].forEach(function (method) {
        var open = MainScene.prototype[method];
        MainScene.prototype[method] = function () {
            if (run && run.phase === "returning") watch(run, this, "returning", "Không tải được tiến độ Tháp Vô Tận.");
            return open.apply(this, arguments);
        };
    });

    var fightProto = FightLayer.prototype;
    var initTop = fightProto.initTopLayer;
    fightProto.initTopLayer = function () {
        var status = MAINSCENE.currentViewStatus;
        var endless = status === MAINSCENE.NOENDTOWER_VIEW || status === MAINSCENE.NOENDTOWER_EX;
        var current = run;
        // Chi khi dang Tu leo moi doi Auto/toc do, theo lua chon cua nguoi choi. Danh thuong thi giu nguyen.
        if (!this.lock && !this.firstplay && endless && current && current.phase === "starting") {
            var manager = BattleManager.shared();
            this._shinobiOldTowerSpeed = manager.getSpeed();
            manager.ai.autoFight(!!current.autoSkill);
            if (current.speed3) manager.setSpeed(3);
        }
        initTop.apply(this, arguments);
        if (endless && current && current.phase === "starting" && this.bmList[0] &&
            current.formation.signCode && this.bmList[0].signCode === current.formation.signCode) {
            current.phase = "fighting";
            current.formation = null;
            current.view = null;
            current.battle = this;
            stopButton(current, this._topLayer, WINSIZE.width - 125, 255);
        }
    };

    var settle = fightProto.NOEndFightEnd;
    fightProto.NOEndFightEnd = function () {
        var current = run;
        if (current && current.battle === this && current.phase === "fighting") {
            current.phase = "settling";
            watch(current, this, "settling", "Tự leo đã dừng vì chưa nhận được kết quả trận.");
        }
        return settle.apply(this, arguments);
    };

    var exitFight = FightScene.prototype.onExit;
    FightScene.prototype.onExit = function () {
        var layer = this.layer;
        if (run && run.battle === layer && run.phase !== "returning") stop();
        try {
            return exitFight.apply(this, arguments);
        } finally {
            if (layer && layer._shinobiOldTowerSpeed !== undefined) BATTLE_SPEED = layer._shinobiOldTowerSpeed;
        }
    };

    var resultProto = FightEndView.prototype;
    var showResult = resultProto.refreshView;
    var closeResult = resultProto.onClose;
    resultProto.refreshView = function (result) {
        showResult.apply(this, arguments);
        var current = run, panel = this;
        if (!current || current.phase !== "settling" || !this.bm ||
            this.bm.signCode !== current.battle.bmList[0].signCode) return;
        current.won = Boolean(this.bm.result) && result !== Cache.FAIl;
        current.phase = "result";
        current.result = this;
        stopButton(current, this, WINSIZE.width - 150, 245);
        this.scheduleOnce(function () {
            if (run === current && current.phase === "result") panel.onClose();
        }, 1.5);
    };
    resultProto.onClose = function () {
        if (this._shinobiTowerClosing) return;
        if (run && run.result === this) {
            this._shinobiTowerClosing = true;
            run.phase = "returning";
            clearControl(run);
            run.result = null;
        }
        return closeResult.apply(this, arguments);
    };
})();
} catch (e) { try { cc.log("[TOWER-AUTO] loi: " + e); } catch (e2) {} }
// Shinobi tower auto - end

// Shinobi expedition rank - begin
var ShinobiExpeditionRankView = BaseLayer.extend({
    ctor: function (data) {
        this._rankData = data;
        this._page = 0;
        this._pageSize = 4;
        this._pageCount = Math.max(1, Math.ceil(data.rows.length / this._pageSize));
        this._super();
    },

    addRes: function () {
        if (cc.spriteFrameCache.getSpriteFrame("pvp_panel.png")) return this._super();
        return this._super([res.Pvp_plist, res.Pvp_png]);
    },

    initLayer: function () {
        this._super();
        var data = this._rankData;
        var board = this._board = NumUnit.initImage(WINSIZE.width / 2, WINSIZE.height / 2, resPlist.shop_mainpanel, this);
        var scale = Math.min(1, (WINSIZE.width - 94) / board.width, (WINSIZE.height - 94) / board.height);
        board.setScale(scale);
        var title = NumUnit.initImage(board.width / 2, board.height - 28, UiRes.text_di_red, board);
        title.setScaleX(0.72);
        NumUnit.initLabel(board.width / 2, title.y, board, 30, "BXH Tranh Bá Siêu Khó", cc.color.WHITE);
        NumUnit.initBtnClose(board.x + scale * board.width / 2 - 12, board.y + scale * board.height / 2 - 12, this, this.onClose, 5);

        var keyId = data.keyId || 10430;
        var amounts = data.rankKeys || [10, 7, 5];
        var keyConfig = Config.item[keyId];
        if (keyConfig && cc.spriteFrameCache.getSpriteFrame("item_" + keyConfig.icon_id + ".jpg")) {
            var key = NumUnit.initImageTwo(board.width / 2 - 235, board.height - 83,
                "#item_" + keyConfig.icon_id + ".jpg", "#item_frame_" + keyConfig.quality + ".png", board);
            key.setScale(0.49);
        }
        NumUnit.initLabel(board.width / 2 + 25, board.height - 81, board, 22,
            "Top 1 · " + amounts[0] + "      Top 2 · " + amounts[1] + "      Top 3 · " + amounts[2] + " Key Vàng",
            cc.color(255, 222, 126));

        this._rowsLayer = cc.Node.create();
        board.addChild(this._rowsLayer, 1);
        this._pageLabel = NumUnit.initLabel(board.width / 2, 40, board, 22, "", cc.color.WHITE);
        this._prevPage = this.pageButton(board.width / 2 - 120, "Trước", -1);
        this._nextPage = this.pageButton(board.width / 2 + 120, "Sau", 1);
        this.renderPage();
    },

    pageButton: function (x, text, step) {
        var item = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, function () {
            this._page += step;
            this.renderPage();
        }, this);
        NumUnit.initLabelYellow(item.width / 2, item.height / 2, item, 22, text);
        item.setPosition(x, 40);
        var menu = cc.Menu.create(item);
        menu.setPosition(0, 0);
        this._board.addChild(menu, 2);
        return item;
    },

    renderPage: function () {
        var rows = this._rankData.rows;
        var board = this._board;
        var layer = this._rowsLayer;
        var start = this._page * this._pageSize;
        layer.removeAllChildren();
        this._pageLabel.setString(this._pageCount > 1 ? (this._page + 1) + " / " + this._pageCount : "");
        this._prevPage.setVisible(this._page > 0);
        this._nextPage.setVisible(this._page + 1 < this._pageCount);
        if (!rows.length) {
            NumUnit.initLabel(board.width / 2, board.height / 2, layer, 26, "Hôm nay chưa có lượt hoàn thành đủ 50 ải.", cc.color.WHITE);
            return;
        }
        var rowSpace = (board.height - 170) / this._pageSize;
        for (var i = start; i < Math.min(rows.length, start + this._pageSize); i++) {
            this.renderRow(rows[i], i + 1, board.height - 108 - rowSpace * (i - start + 0.5), rowSpace);
        }
    },

    renderRow: function (row, rank, y, rowSpace) {
        var cache = cc.spriteFrameCache;
        var rankedFrame = "pvp_panel_" + rank + ".png";
        var art = rank <= 3 && cache.getSpriteFrame(rankedFrame) ? "#" + rankedFrame : resPlist.pvp_panel;
        var bg = NumUnit.initImage(this._board.width / 2, y, art, this._rowsLayer);
        bg.setScale(Math.min((this._board.width - 42) / bg.width, (rowSpace - 7) / bg.height));
        var middle = bg.height / 2;
        var badge = "pvp_win_" + rank + ".png";
        if (rank <= 3 && cache.getSpriteFrame(badge)) {
            NumUnit.initImage(70, middle, resPlist.rank_floor, bg);
            NumUnit.initImage(70, middle, "#" + badge, bg);
        } else {
            NumUnit.initLabelBMF(70, middle, bg, 30, rank, font.font_rank_fnt);
        }

        var icon = gamePlayer.getIcon(row.head_icon, true);
        var frame = gamePlayer.getFrame(row.head_icon, true);
        if (cache.getSpriteFrame(icon) && cache.getSpriteFrame(frame)) {
            var portrait = NumUnit.initImageTwo(174, middle, "#" + icon, "#" + frame, bg);
            portrait.setScale(0.66);
        }

        var name = row.name || LANSTR.nonameteam;
        var namePlate = NumUnit.initImage(bg.width * 0.48, middle, resPlist.rank_name_floor, bg);
        var nameText = NumUnit.initLabel(namePlate.width / 2, namePlate.height / 2 + 8, namePlate, 29, name, cc.color.WHITE);
        if (nameText.width > namePlate.width - 30) nameText.setScale((namePlate.width - 30) / nameText.width);
        if (row.level) NumUnit.initLabel(namePlate.width / 2, namePlate.height / 2 - 20, namePlate, 21, "Lv. " + row.level, cc.color(255, 220, 135));
        var total = Math.max(0, Math.round(row.total_ms / 100));
        var seconds = ((total % 600) / 10).toFixed(1);
        var time = Math.floor(total / 600) + ":" + (Number(seconds) < 10 ? "0" : "") + seconds;
        NumUnit.initLabel(bg.width - 98, middle, bg, 30, time, cc.color(255, 224, 139));
    }
});

(function () {
    if (typeof MopupRewardItem === "undefined") return;
    var init = MopupRewardItem.prototype.init_data;
    MopupRewardItem.prototype.init_data = function (reward) {
        if (reward.type !== BOXDROPTYPE_COIN) return init.apply(this, arguments);
        var icon = NumUnit.initImageTwo(0, 0, ConfigGoods2.getTexture(ConfigGoods2.PRICE_STONE),
            "#item_frame_1.png", this, 2);
        NumUnit.initLabel(icon.width - 20, 15, icon, 26, reward.amount, cc.color.WHITE);
    };
})();
// Shinobi expedition rank - end


// Shinobi animated avatar frames - begin
(function () {
    "use strict";
    if (typeof cc === "undefined" || typeof Player === "undefined") return;
    var definitions = {"302":{"path":"res/avatar_frames/animated-302.png","rects":[[1,1,250,250],[253,1,250,250],[505,1,250,250],[1,253,250,250],[253,253,250,250],[505,253,250,250],[1,505,250,250],[253,505,250,250],[505,505,250,250]],"sequence":[0,0,0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7,7,7,7,7,7,8,8,8,8,8,8],"rate":24},"303":{"path":"res/avatar_frames/animated-303.png","rects":[[1,1,216,168],[219,1,216,168],[437,1,216,168],[655,1,216,168],[873,1,216,168],[1,171,216,168],[219,171,216,168],[437,171,216,168],[655,171,216,168],[873,171,216,168],[1,341,216,168],[219,341,216,168],[437,341,216,168],[655,341,216,168],[873,341,216,168],[1,511,216,168],[219,511,216,168],[437,511,216,168],[655,511,216,168],[873,511,216,168]],"sequence":[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,15,16,16,17,17,18,18,19,19],"rate":24},"305":{"path":"res/avatar_frames/animated-304.png","rects":[[1,1,216,168],[219,1,216,168],[437,1,216,168],[655,1,216,168],[873,1,216,168],[1091,1,216,168],[1,171,216,168],[219,171,216,168],[437,171,216,168],[655,171,216,168],[873,171,216,168],[1091,171,216,168],[1,341,216,168],[219,341,216,168],[437,341,216,168],[655,341,216,168],[873,341,216,168],[1091,341,216,168],[1,511,216,168],[219,511,216,168],[437,511,216,168],[655,511,216,168],[873,511,216,168],[1091,511,216,168],[1,681,216,168],[219,681,216,168],[437,681,216,168],[655,681,216,168],[873,681,216,168],[1091,681,216,168],[1,851,216,168],[219,851,216,168],[437,851,216,168],[655,851,216,168],[873,851,216,168],[1091,851,216,168]],"sequence":[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,15,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29,30,30,31,31,32,32,33,33,34,34,35,35],"rate":24},"306":{"path":"res/avatar_frames/animated-307.png","rects":[[1,1,216,249],[219,1,216,249],[437,1,216,249],[655,1,216,249],[873,1,216,249],[1,252,216,249],[219,252,216,249],[437,252,216,249],[655,252,216,249],[873,252,216,249],[1,503,216,249],[219,503,216,249],[437,503,216,249],[655,503,216,249],[873,503,216,249],[1,754,216,249],[219,754,216,249],[437,754,216,249],[655,754,216,249],[873,754,216,249]],"sequence":[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,15,16,16,17,17,18,18,19,19],"rate":24},"550":{"path":"res/avatar_frames/animated-901.png","rects":[[1,1,216,168],[219,1,216,168],[437,1,216,168],[655,1,216,168],[873,1,216,168],[1091,1,216,168],[1,171,216,168],[219,171,216,168],[437,171,216,168],[655,171,216,168],[873,171,216,168],[1091,171,216,168],[1,341,216,168],[219,341,216,168],[437,341,216,168],[655,341,216,168],[873,341,216,168],[1091,341,216,168],[1,511,216,168],[219,511,216,168],[437,511,216,168],[655,511,216,168],[873,511,216,168],[1091,511,216,168],[1,681,216,168],[219,681,216,168],[437,681,216,168],[655,681,216,168],[873,681,216,168],[1091,681,216,168]],"sequence":[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,15,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23,24,24,25,25,26,26,27,27,28,28,29,29],"rate":24},"740":{"path":"res/avatar_frames/animated-740.png","rects":[[1,1,250,250],[253,1,250,250],[505,1,250,250],[757,1,250,250],[1,253,250,250],[253,253,250,250],[505,253,250,250],[757,253,250,250],[1,505,250,250],[253,505,250,250]],"sequence":[0,0,0,1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,6,6,6,7,7,7,8,8,8,9,9,9],"rate":24}}; delete definitions[306];
    /* KHUNG-307-790 */
    definitions[307] = {"path":"res/avatar_frames/animated-308.png","rects":[[1,1,216,168],[219,1,216,168],[437,1,216,168],[655,1,216,168],[873,1,216,168],[1091,1,216,168],[1309,1,216,168],[1,171,216,168],[219,171,216,168],[437,171,216,168],[655,171,216,168],[873,171,216,168],[1091,171,216,168],[1309,171,216,168],[1,341,216,168],[219,341,216,168],[437,341,216,168],[655,341,216,168],[873,341,216,168],[1091,341,216,168],[1309,341,216,168],[1,511,216,168],[219,511,216,168],[437,511,216,168],[655,511,216,168],[873,511,216,168],[1091,511,216,168],[1309,511,216,168],[1,681,216,168],[219,681,216,168],[437,681,216,168],[655,681,216,168],[873,681,216,168],[1091,681,216,168],[1309,681,216,168],[1,851,216,168],[219,851,216,168],[437,851,216,168],[655,851,216,168],[873,851,216,168]],"sequence":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39],"rate":24};
    definitions[790] = {"path":"res/avatar_frames/animated-790.png","rects":[[1,1,216,168],[219,1,216,168],[437,1,216,168],[655,1,216,168],[873,1,216,168],[1091,1,216,168],[1,171,216,168],[219,171,216,168],[437,171,216,168],[655,171,216,168],[873,171,216,168],[1091,171,216,168],[1,341,216,168],[219,341,216,168],[437,341,216,168],[655,341,216,168],[873,341,216,168],[1091,341,216,168],[1,511,216,168],[219,511,216,168],[437,511,216,168],[655,511,216,168],[873,511,216,168],[1091,511,216,168]],"sequence":[0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,15,15,16,16,17,17,18,18,19,19,20,20,21,21,22,22,23,23],"rate":24};
    var animations = {};
    var byKey = {};
    function register(id) {
        if (animations[id]) {
            var lostKey = "item_" + id + ".png";
            if ((id == 307 || id == 790) && !cc.spriteFrameCache.getSpriteFrame(lostKey)) {
                delete animations[id];
            } else return animations[id];
        }
        var data = definitions[id];
        var frames = data.rects.map(function (rect) {
            return new cc.SpriteFrame(data.path, cc.rect(rect[0], rect[1], rect[2], rect[3]));
        });
        var first = frames[data.sequence[0]];
        first._shinobiFrameId = id;
        var item = typeof Config !== "undefined" && Config.item && Config.item[id];
        var key = "item_" + (item && item.icon_id || id) + ".png";
        byKey[key] = id;
        cc.spriteFrameCache.addSpriteFrame(first, key);
        animations[id] = { frames: frames, first: first, sequence: data.sequence, rate: data.rate };
        return animations[id];
    }
    function registerAll() {
        Object.keys(definitions).forEach(register);
    }
    var reset = Player.prototype.onReset;
    Player.prototype.onReset = function () {
        var result = reset.apply(this, arguments);
        registerAll();
        return result;
    };
    var getFrame = Player.prototype.getFrame;
    Player.prototype.getFrame = function (icon) {
        var id = Math.floor((icon || this.icon) / 100000);
        if (definitions[id]) register(id);
        return getFrame.apply(this, arguments);
    };
    var setFrame = cc.Sprite.prototype.setSpriteFrame;
    function watch(sprite, frame) {
        var id = typeof frame === "string" ? byKey[frame] : frame && frame._shinobiFrameId;
        if (sprite._shinobiFrameTick) {
            sprite.unschedule(sprite._shinobiFrameTick);
            sprite._shinobiFrameTick = null;
        }
        if (!id) return;
        var animation = register(id);
        var elapsed = 0, current = animation.sequence[0];
        var tick = function (dt) {
            elapsed = (elapsed + dt) % (animation.sequence.length / animation.rate);
            var next = animation.sequence[Math.floor(elapsed * animation.rate)];
            if (next === current) return;
            current = next;
            setFrame.call(sprite, animation.frames[next]);
        };
        sprite._shinobiFrameTick = tick;
        sprite.schedule(tick);
    }
    cc.Sprite.prototype.setSpriteFrame = function (frame) {
        var result = setFrame.apply(this, arguments);
        watch(this, frame);
        return result;
    };
    var init = cc.Sprite.prototype.initWithSpriteFrame;
    cc.Sprite.prototype.initWithSpriteFrame = function (frame) {
        var result = init.apply(this, arguments);
        if (result !== false && !this._shinobiFrameTick) watch(this, frame);
        return result;
    };
    registerAll();
    if (typeof Netty !== "undefined") {
        var send = Netty.prototype.sendPackage;
        Netty.prototype.sendPackage = function (command, args) {
            if (command === "GetAllEvents") {
                args = (args || []).slice();
                if (args.indexOf("coin_exchange_v1") < 0) args.push("coin_exchange_v1");
                return send.call(this, command, args);
            }
            var id = args && Number(args[1]);
            if (command === "ReceivedEventAward" && id >= 15836008 && id <= 15836012 && args.length < 4) {
                var request = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + "-frame";
                return send.call(this, command, [args[0], id, args[2] == null ? 1 : args[2], request]);
            }
            return send.apply(this, arguments);
        };
    }
})();

// Shinobi animated avatar frames - end


/* Mu stealth opacity. */
(function () {
    if (typeof FightDataManager === "undefined") return;
    var proto = FightDataManager.prototype;
    function apply(character, opaque) {
        if (!character || !character.armature) return;
        var body = character.armature;
        if (!opaque) {
            if (character._muBodyOpacity === undefined) character._muBodyOpacity = body.getOpacity();
            if (body.setCascadeOpacityEnabled) body.setCascadeOpacityEnabled(true);
            body.setOpacity(71);
        } else if (character._muBodyOpacity !== undefined) {
            body.setOpacity(character._muBodyOpacity);
            delete character._muBodyOpacity;
        }
    }
    var start = proto.onBuffStartHandler, end = proto.onBuffEndHandler;
    proto.onBuffStartHandler = function(key, time, unit, skill) {
        var result = start.apply(this, arguments);
        if (skill && (skill.config ? skill.config.id : skill.id) == 47601) apply(this.getCharacterById(unit.id), false);
        return result;
    };
    proto.onBuffEndHandler = function(key, time, unit, skill) {
        var result = end.apply(this, arguments);
        if (skill && (skill.config ? skill.config.id : skill.id) == 47601) apply(this.getCharacterById(unit.id), true);
        return result;
    };
})();


/* Mei ground effects. */
(function() {
    if (typeof FightDataManager === "undefined") return;
    var proto = FightDataManager.prototype;
    var start = proto.onBuffStartHandler, end = proto.onBuffEndHandler;
    function idOf(skill) { return skill && (skill.config ? skill.config.id : skill.id); }
    function isPool(id) { return id == 47451 || id == 47452; }
    function layer() {
        var scene = cc.director.getRunningScene();
        return scene && scene.layer && scene.layer._animationDownLayer ? scene.layer : null;
    }
    proto.onBuffStartHandler = function(key, time, unit, skill) {
        var id = idOf(skill);
        if (!isPool(id)) return start.apply(this, arguments);
        var stage = layer();
        if (!stage) return;
        var effects = stage._meiEffects || (stage._meiEffects = {});
        var meta = skill.effects;
        var slot = id + ":" + meta[0].buffStatus;
        if (effects[slot]) stage.removeAnimation(effects[slot]);
        var animation = SkillHelper.instance().getArmatureAnimation(id == 47451 ? 94451 : 94452, "effect");
        if (!animation) return;
        animation.setPosition(meta[0].buffEffVal, meta[1].buffEffVal - 65);
        stage.addAnimation(animation, true);
        juggler.add(animation);
        animation.gotoAndPlay("effect");
        effects[slot] = animation;
    };
    proto.onBuffEndHandler = function(key, time, unit, skill) {
        var id = idOf(skill);
        if (!isPool(id)) return end.apply(this, arguments);
        var stage = layer();
        if (!stage || !stage._meiEffects) return;
        var slot = id + ":" + skill.effects[0].buffStatus;
        var animation = stage._meiEffects[slot];
        if (animation) stage.removeAnimation(animation);
        delete stage._meiEffects[slot];
    };
})();


/* Hiruzen elemental projectile visuals. */
(function() {
    if (typeof FightDataManager === "undefined") return;
    var proto = FightDataManager.prototype, info = proto.getSkillEffectInfo, cast = proto.onCastHandler;
    function elemental(id) { return id >= 47411 && id <= 47415; }
    proto.getSkillEffectInfo = function(id) {
        var effect = info.apply(this, arguments);
        if (!effect || !elemental(id)) return effect;
        // The handoff art is DragonBones, while the data rows use the original shuriken format.
        var visual = Object.create(effect);
        visual.fly_type = 1;
        visual.hurt_type_1 = 1;
        return visual;
    };
    proto.onCastHandler = function(key, time, unit, action) {
        var id = action && action.skill && action.skill.config.id;
        if (!elemental(id)) return cast.apply(this, arguments);
        var character = this.getCharacterById(unit.id);
        if (!character || !action.target ||
            (typeof BattleVisualSettings !== "undefined" && BattleVisualSettings.reduced())) return;
        var fx = this.getSkillEffectInfo(id);
        if (!fx) return;
        var direction = character.scaleX;
        character.scaleX = action.target.getCurPosition().x >= character.getPosition().x ? 1 : -1;
        try {
            SkillHelper.instance().playFlyEffect(fx, character, action);
        } finally {
            character.scaleX = direction;
        }
    };
})();

/* Begin client talent battle engine. */
if (typeof HiruzenTalents === "undefined") {
/**
 * Created with JetBrains WebStorm.
 * User: A2XM
 * Date: 14-5-20
 * Time: 上午10:55
 *
 *  战斗动作生成器
 *
 */


var LOCUSSPEED = 1800;                     //飞行道具飞行速度
var STIFFTIME = 300;                        //受击硬直时间
var PUSHSTIFFTIME = 800;                    //击退、击飞、牵引硬直时间
var DRAGDISTANCE = 50;                      //牵引至目标的最近距离
var NEWUNITIDBEGIN = 100000000000;          //召唤或者复活增加的ID值
var NEWUNITIHTZS = 20000000000;             //复活敌方需要额外增加的id;


/* KAWAKI-CU-MAY-KHACH */
// Kawaki (Cũ) 19210: phong ấn, xuyên 63% khiên, DR-V2 và Hấp Thụ Nhẫn Thuật khi đi ải
var hasKawakiSeal = function (unit) {
    for (var i = 0; i < unit.actions.length; i++) {
        var sk = unit.actions[i].skill, id = sk.config.id;
        if (id < 39221 || id > 39225) continue;
        var sealer = unit.actions[i].actor;
        if (!sealer || !sealer.hero || !sealer.hero.quality || sealer.hero.quality.quality < 17) continue;
        for (var j = 0; j < sk.effects.length; j++)
            if (sk.effects[j].isactive && sk.effects[j].buffStatus == SKILLEFFECT_BUFFLIMIT) return true;
    }
    return false;
};
var kawakiCuCo = function (unit, ids) {
    if (!unit || !unit.hero || !unit.hero.config || unit.hero.config.id != 19210) return false;
    var skills = unit.hero.getSkills();
    for (var i = 0; i < skills.length; i++)
        if (skills[i] && ids.indexOf(Number(skills[i].config.id)) >= 0) return true;
    return false;
};
var hasKawakiKarma = function (actor) { return kawakiCuCo(actor, [29224, 39224]); };
var KawakiTimedTalent = {
    ID: 49221,
    PERIOD: 10000,
    chakra: function (level) { return level >= 3 ? 1 : (level == 2 ? 0.75 : 0.5); },
    physic: function (level) { return level >= 6 ? 1 : (level == 5 ? 0.75 : (level == 4 ? 0.5 : 0)); },
    talent: function (unit) {
        if (unit.hero.isTfDual && unit.hero.isTfDual()) {
            var primary = unit.hero.getSelTfSkill();
            if (!primary || primary.config.id != this.ID) return null;
        }
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++)
            if (skills[i] && skills[i].config.id == this.ID && skills[i].status == 0 && skills[i].getLevel() > 0) return skills[i];
        return null;
    },
    tick: function (unit, bmg, time) {
        if (unit.id == -1 || !unit.hero || !unit.hero.config || unit.hero.config.id != 19210 || !(unit.getHp() > 0)) return;
        // DR-V2 (Vượt +2, Thân Thể Karma+): tự giải mọi khống chế, bị phong ấn thì không
        if (kawakiCuCo(unit, [39224]) && unit.hasDebuffEx() && !hasKawakiSeal(unit) && unit.getRdn(100) < 35) unit.removeAllDebuffEx();
        if (!Config.skill[this.ID]) return;
        var talent = this.talent(unit);
        if (!talent) return;
        talent.cooldown = 99;
        if (unit._kawakiTalentModel !== bmg.battleModle) { unit._kawakiTalentModel = bmg.battleModle; unit._kawakiTalentNext = 0; }
        if (time < unit._kawakiTalentNext) return;
        unit._kawakiTalentNext = time + this.PERIOD;
        var level = talent.getLevel(), targets = [unit], pool = unit.getAliveFriends(bmg.battleModle).slice(0);
        var extra = unit.hero.quality && unit.hero.quality.quality >= 18 ? 2 : 0;
        while (targets.length < extra + 1 && pool.length > 0) {
            var friend = pool.splice(unit.getRdn(pool.length), 1)[0];
            if (!friend || friend == unit || friend.calledUnit || !(friend.getHp() > 0) || friend.hasDissapear()) continue;
            targets.push(friend);
        }
        for (var t = 0; t < targets.length; t++) {
            var skill = new Skill(Config.skill[this.ID]);
            skill.setLevel(level);
            BattleActionGenerater.instance().generateLogic(unit, {skill: skill}, targets[t], null, time, [], [], 0, null);
        }
    }
};
(function () {
    var process = BattleUnit.prototype.onProcess;
    BattleUnit.prototype.onProcess = function (bmg, time) {
        KawakiTimedTalent.tick(this, bmg, time);
        return process.apply(this, arguments);
    };
})();

/* KAWAKI-CU-CHOANG */ // Isshiki Giáng Lâm+ (39225): choáng + phong ấn không bị giải khống chế thường gỡ; Vượt +3: đang bị phong ấn thì không tự giải được
(function (P) {
    var HAM = ["removeAllDebuff", "hasDebuff"], TU_GIAI = ["hasJieYin", "hasJieYinDanTi"], i;
    function boc(ten) {
        var goc = P[ten];
        if (typeof goc !== "function") return;
        P[ten] = function () {
            var an = null, acts = this.actions || [];
            for (var a = 0; a < acts.length; a++) {
                var sk = acts[a] && acts[a].skill;
                if (!sk || !sk.config || sk.config.id != 39225) continue;
                for (var e = 0; e < sk.effects.length; e++)
                    if (sk.effects[e].isactive) { (an || (an = [])).push(sk.effects[e]); sk.effects[e].isactive = false; }
            }
            if (!an) return goc.apply(this, arguments);
            try { return goc.apply(this, arguments); }
            finally { for (var k = 0; k < an.length; k++) an[k].isactive = true; }
        };
    }
    function chan(ten) {
        var goc = P[ten];
        if (typeof goc !== "function") return;
        P[ten] = function () {
            var r = goc.apply(this, arguments);
            return r && typeof hasKawakiSeal === "function" && hasKawakiSeal(this) ? null : r;
        };
    }
    for (i = 0; i < HAM.length; i++) boc(HAM[i]);
    for (i = 0; i < TU_GIAI.length; i++) chan(TU_GIAI[i]);
})(BattleUnit.prototype);

var BattleActionGenerater = cc.Class.extend({

    /**
     * 生成一个战斗动作
     * @param actor             施法者
     * @param idea              想法
     * @param attackGroup       进攻队伍
     * @param defenceGroup      防守队伍
     * @param timepoint         发生时间点
     * @returns {Array}
     */
    generate: function(actor, idea, attackGroup, defenceGroup, timepoint) {
        var rtn = [];
        FourHeroTalents.install();
        BonTuongTalents.prepare(actor, idea, timepoint);
        if (idea.skill.config.id == 40801) {
            var enemies = actor.getAliveEnemy(BattleManager.shared().battleModle, false, false).slice();
            var actorX = actor.getCurPosition().x;
            enemies.sort(function(a, b) {
                return Math.abs(a.getCurPosition().x - actorX) - Math.abs(b.getCurPosition().x - actorX);
            });
            idea.target = enemies.shift();
            idea.appendTargets = enemies;
        }
        LeeTalents.install();
        LeeTalents.update(actor, timepoint);
        idea._leeCast = actor._lee && actor._lee.skill.config.id == 40071 ? {life: actor._lee, lastHit: timepoint} : null;
        idea._clayCast = actor.hero && actor.hero.config.id == 10310 ? [] : null;
        MuTalents.rememberTarget(actor, idea, BattleManager.shared().battleModle);
        idea._meiCast = actor.hero && actor.hero.config.id == 10450 ? [] : null;
        MeiTalents.prepareWall(actor, idea, BattleManager.shared().battleModle);
        // RB8 Itachi 40122
        if (idea.skill && idea.skill.config.id == 10120 && actor.hero && actor.hero.config.id == 10120) {
            var rb8Skills = actor.hero.getSkills();
            for (var rb8Index = 0; rb8Index < rb8Skills.length; rb8Index++) {
                var rb8Skill = rb8Skills[rb8Index];
                if (rb8Skill && rb8Skill.config.id == 40122) {
                    idea.skill = rb8Skill;
                    var rb8Enemies = actor.getAliveEnemy(BattleManager.shared().battleModle, false, false).slice();
                    idea.appendTargets = rb8Enemies.filter(function(enemy){return enemy !== idea.target;});
                    break;
                }
            }
        }
        HakuTalentMechanics.beforeCast(this, actor, idea, timepoint);

        if (idea.target != null)
        {
            var ba = this.generateLogic(actor, idea, idea.target, idea.appendTargets, timepoint, attackGroup, defenceGroup, 0, null);
            if (ba != null)
            {
                rtn.push(ba);
            }
        }


        //为额外的目标发配技能影响，此action不返回施法者动作记录
        if (idea.appendTargets && idea.appendTargets.length > 0 && idea.target.id != -1)
        {
            for (var i = 0; i < idea.appendTargets.length; i++)
            {
                this.generateLogic(actor, idea, idea.appendTargets[i], null, timepoint, attackGroup, defenceGroup, i + 1, ba.linkRdn);
            }
        }

        if (rtn.length) FourHeroTalents.beforeCast(this, actor, idea.skill, timepoint, BattleManager.shared());
        if (rtn.length) HiruzenTalents.cast(actor, idea, timepoint, BattleManager.shared().battleModle);
        if (rtn.length) BonTuongTalents.cast(actor, idea, timepoint, BattleManager.shared().battleModle);
        return rtn;
    },

    /**
     * 为施法者生成一个battleAction
     * @param actor
     * @param idea
     * @param target
     * @param appendTargets
     * @param timepoint
     * @param ag
     * @param dg
     * @param ind                        多目标技能发射延时（依次增加）
     * @param actRdn                        随机链接技能的随机值
     * @returns {BattleAction}
     */
    generateLogic: function(actor, idea, target, appendTargets, timepoint, ag, dg, ind, actRdn) {
        var sk = idea.skill;
        var cfg = sk.config;

        var ba = new BattleAction();
        ba.actor = actor;
        ba.target = target;
        ba.appendTargets = appendTargets;
        ba.skill = idea.skill;
        ba.casterAction = true;
        if (target.id == -1)
        {
            //地板技能
            ba.groundPos = target.getCurPosition();
            BattleManager.shared().groundGrounp.push(target);
        }

        //特殊处理：迪达拉自爆技能（当技能id为20311时，判断actor血量是否小于等于10%，是则提高50%的伤害(标志位)，并且在动作完成时杀死迪达拉）
        if (sk.config.id == 20311)
        {
            var hpper = actor.getHp() / actor.getMaxHp();
            if (hpper <= .2)
            {
                var clonesk = sk.clone();
                clonesk.config = Config.skill[20315];
                ba.explodeMode = true;
                ba.skill = clonesk;
                sk = clonesk;
            }
        }

        //特殊处理：佩恩大招 20381（大招）的时候，随机改成20385或20386
        if (sk.config.id == 20381)
        {
            var clonesk = sk.clone();
            var rdn = actor.getRdn(100);
            if (actRdn != null)
            {
                rdn = actRdn;
            }
            if (rdn < 50)
            {
                clonesk.config = Config.skill[20385];
            } else
            {
                clonesk.config = Config.skill[20386];
            }
            ba.linkRdn = rdn;
            ba.skill = clonesk;
            sk = clonesk;
            cfg = sk.config;
        }


        //特殊处理：小南 20362（小招）的时候，随机改成20366或20367或20368
        //特殊处理：三代 20413（小招）的时候，随机换成20415，20416，20417中的一个
        //特殊处理：博人 11000（小招）的时候，随机改成21008，21009，21010
        //特殊处理：成年勘九郎 21015（小招）的时候，随机改成21016，21017，21018
        //特殊处理：大筒木羽衣 21027（小招）的时候，随机改成21028，21029
        if ((sk.config.id == 20362 || sk.config.id == 20413 || sk.config.id == 11000 || sk.config.id == 21015 || sk.config.id == 21027) && sk.clonesk)
        {
            var sourcesk = sk;
            var clonesk = sk.clonesk;
            ba.linkRdn = rdn;
            ba.skill = clonesk;
            sk.clonesk = null;
            sk = clonesk;
            sk.sourceskill = sourcesk;
            cfg = sk.config;
        }


        var o1 = this.isEffectEffcted(actor, cfg, sk, "1");
        var o2 = this.isEffectEffcted(actor, cfg, sk, "2");
        var o3 = this.isEffectEffcted(actor, cfg, sk, "3");


        if (o1 || o2 || o3)
        {
            //如果有效果触发,将技能复制并push至目标受攻击堆栈，返回施法BattleAction
            var effsk = ba.skill.clone();
            var efba = new BattleAction();

            //没有计算移除影响时间，在实际产生影响时计算（因为需要判断改效果的类型）
            var skdamdelay = this.getSkillDelayDamtime(actor, target, cfg);
            if (o1)
            {
                effsk.effects[0].isactive = true;
                //当前时间 + 技能本身效果产生延时 + 间隔产生时间 - 大招暂停时间
                //effsk.effects[0].startCountPoint = timepoint + skdamdelay + ind*cfg.getValByKey("mutidam_time") - sk.castpause;
                //现在大招不暂停战斗系统，因此不需要再减暂停时间
                effsk.effects[0].startCountPoint = timepoint + skdamdelay + ind * cfg.getValByKey("muti_target_time");

            }

            if (o2)
            {
                effsk.effects[1].isactive = true;
                //            effsk.effects[1].startCountPoint = timepoint + skdamdelay + ind*cfg.getValByKey("mutidam_time") - sk.castpause;
                //现在大招不暂停战斗系统，因此不需要再减暂停时间
                effsk.effects[1].startCountPoint = timepoint + skdamdelay + ind * cfg.getValByKey("muti_target_time");
            }

            if (o3)
            {
                effsk.effects[2].isactive = true;
                //            effsk.effects[2].startCountPoint = timepoint + skdamdelay + ind*cfg.getValByKey("mutidam_time") - sk.castpause;
                //现在大招不暂停战斗系统，因此不需要再减暂停时间
                effsk.effects[2].startCountPoint = timepoint + skdamdelay + ind * cfg.getValByKey("muti_target_time");
            }
            efba.actor = actor;
            efba.target = target;
            efba.skill = effsk;
            efba._hakuCastRef = actor._hakuCastRef;
            efba._leeCast = idea._leeCast;
            if (efba._leeCast) {
                efba._leeCast.lastHit = Math.max(efba._leeCast.lastHit, effsk.effects[0].startCountPoint);
            }
            efba._clayCast = idea._clayCast;
            efba._meiCast = idea._meiCast;
            if (idea._meiWallTime) efba._meiWallTime = target === actor ? cfg.getValByKey("time") : idea._meiWallTime;
            efba._hakuHitRef = actor._hakuHitRef;
            efba.casterAction = false;
            if (ba.explodeMode)
            {
                efba.explodeMode = true;
            }

            //如果是跳跃技能，则需要告知跳跃次数
            if (cfg.getValByKey("arng") == SKILLARNG_JUMP)
            {
                efba.jumpAction = cfg.getValByKey("lauch_num");
            }


            target.addBattleAction(efba);

            //施法增加能量(仅对第一目标使用时增加，附加目标计算时不增加能量）
            if ((cfg.getValByKey("type") == SKILLTYPE_RATE || cfg.getValByKey("type") == SKILLTYPE_COOLDOWN || cfg.getValByKey("type") == SKILLTYPE_ONSTART) && appendTargets != null)
            {
                //            actor.setPower(actor.getPower()+10);
                actor.setPower(actor.getPower() + 7);
            }


            //如果是共生则多复制一个到施法者身上（特殊处理）,并将目标的共生buff删除
            if ((cfg.getValByKey("var_1_effect") == SKILLEFFECT_DAMAGECOPY ||
                cfg.getValByKey("var_2_effect") == SKILLEFFECT_DAMAGECOPY ||
                cfg.getValByKey("var_3_effect") == SKILLEFFECT_DAMAGECOPY
            ) && appendTargets != null)
            {

                //如果目标有无敌或消失，则不起作用
                if (target.hasImmunity())
                {
                    for (var ii = 0; ii < target.actions.length; ii++)
                    {
                        if (target.actions[ii] == efba)
                        {
                            target.actions.splice(ii, 1);
                            break;
                        }
                    }
                } else
                {
                    var has = false;
                    var efbacp = efba.clone();
                    if (cfg.getValByKey("var_1_effect") != SKILLEFFECT_DAMAGECOPY)
                    {
                        efbacp.skill.effects[0] = BattleSkillEffect.newOneUnit();
                    } else
                    {
                        efbacp.skill.effects[0].feedbackTarget = target;
                        efba.skill.effects[0].buffStatus = 0;
                        has = true;
                    }
                    if (cfg.getValByKey("var_2_effect") != SKILLEFFECT_DAMAGECOPY)
                    {
                        efbacp.skill.effects[1] = BattleSkillEffect.newOneUnit();
                    } else
                    {
                        efbacp.skill.effects[1].feedbackTarget = target;
                        efba.skill.effects[1].buffStatus = 0;
                        has = true;
                    }
                    if (cfg.getValByKey("var_3_effect") != SKILLEFFECT_DAMAGECOPY)
                    {
                        efbacp.skill.effects[2] = BattleSkillEffect.newOneUnit();
                    } else
                    {
                        efbacp.skill.effects[2].feedbackTarget = target;
                        efba.skill.effects[2].buffStatus = 0;
                        has = true;
                    }
                    if (has)
                    {
                        efbacp.casterAction = false;
                        actor.addBattleAction(efbacp);
                    }
                }
            }

            //特殊处理：查克拉感知，如果是主动大招，则为所有的有感知buff单位加查克拉
            if ((sk.config.getValByKey("type") == SKILLTYPE_DRIVING) && appendTargets != null)
            {
                var allunit = ag.concat(dg);
                for (var i = 0; i < allunit.length; i++)
                {
                    var unit = allunit[i];
                    var mfske = unit.hasMagicFeel();
                    if (mfske != null)
                    {
                        var poweradd = 0;
                        if (mfske.buffEffVal2 == 0)
                        {
                            poweradd = mfske.buffEffVal;
                        } else
                        {
                            poweradd = unit.getMaxPower() * mfske.buffEffVal;
                        }
                        var realadd = unit.setPower(unit.getPower() + poweradd);

                        if (realadd > 0)
                        {
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onPowerUp, timepoint, unit, realadd);

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onPowerUp, [timepoint, unit, realadd]);
                            }

                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + unit.hero.config.name + "(id:" + unit.id + ",x:" + unit.getCurPosition().x + ",y:" + unit.getCurPosition().y + ")】获得了 " + poweradd + " 点能量");
                            }
                        }

                    }
                }
            }



            //将已使用的技能设置冷却
            if (appendTargets != null)
            {
                if (sk.sourceskill != null)
                {
                    sk.sourceskill.cooldown += sk.sourceskill.config.getValByKey("cd_rnd");
                } else
                {
                    sk.cooldown += sk.config.getValByKey("cd_rnd");
                }
            }

            // 主动大招释放后消耗全部能量，防止无限连发大招
            if (sk.config.getValByKey("type") == SKILLTYPE_DRIVING)
            {
                actor.setPower(0);
            }


            //将其他技能的冷却轮减1
            if (appendTargets != null)
            {
                for (var i = 0; i < actor.hero.getSkills().length; i++)
                {
                    var ele = actor.hero.getSkills()[i];
                    if (ele == (sk.sourceskill == null ? sk : sk.sourceskill))
                    {
                        continue;
                    }

                    ele.cooldown--;
                    if (ele.cooldown < 0)
                    {
                        ele.cooldown = 0;
                    }
                }
            }

            return ba;
        }
        return null;
    },

    /**
     * 判断这个技能的效果是否会产生
     * @param actor
     * @param cfg
     * @param sk
     * @param effindex
     * @returns {boolean}
     */
    isEffectEffcted: function(actor, cfg, sk, effindex) {
        if (cfg.id == 47411 && effindex == 2) return false;

        //特殊处理：卡卡西大招雷切（如果未达蓄力满值，则不触发第二个效果-眩晕）
        if (cfg.id == 20051 && !actor.skillcatagroyIsMaxCast && effindex == 2)
        {
            return false;
        }

        var rate = Math.floor((cfg.getValByKey("var_" + effindex + "_rat") +
            (sk.getLevel() - 1) * cfg.getValByKey("var_" + effindex + "_rat_inc")) * 100);
        var isEffected = false;
        if (rate >= 100)
        {
            return true;
        }
        if (rate == 0)
        {
            return false;
        }

        // DEV Haku: native legacy branch below discards its random result.
        // Scope the working probability to the new talent; preserve every existing skill.
        if (cfg.id == 40801 && effindex == 2) return true;
        if (cfg.id == 40194 && effindex == 2) return actor.getRdn(100) < Math.round(HakuTalentMechanics.balance("frost", sk.getLevel()).chance * 100);
        this.isInRate(actor, rate, 100);
        return isEffected;
    },

    /**
     * 判断一个随机数是否在指定范围内
     * @param actor
     * @param rate
     * @param toprate
     * @returns {boolean}
     */
    isInRate: function(actor, rate, toprate) {
        var rdn = actor.getRdn(toprate);
        return rdn <= rate;
    },

    /**
     * 计算技能对战斗单位本身造成的伤害 (如果是第一次计算，需计算技能的移除时间）
     * @param unit
     * @param timepoint
     * @param bm
     */
    countSkillEffect: function(unit, timepoint, bm) {
        var acts = unit.actions;
        var rtn = [];
        var ac;


        var len = acts.length;
        for (var i = 0; i < len; i++)
        {
            var isoneactive = false;

            if (acts[i] && acts[i].skill.effects[0].startCountPoint <= timepoint && acts[i].skill.effects[0].isactive && !acts[i].skill.effects[0].doEffStarted)
            {
                ac = this.countSkillEffectByAction(acts[i], 1, bm, timepoint);
                isoneactive = true;
            }

            if (acts[i] && acts[i].target && acts[i].target.getHp() > 0)
            {
                if (acts[i] && acts[i].skill.effects[1].startCountPoint <= timepoint && acts[i].skill.effects[1].isactive && !acts[i].skill.effects[1].doEffStarted)
                {
                    ac = this.countSkillEffectByAction(acts[i], 2, bm, timepoint);
                    isoneactive = true;
                }
                if (acts[i] && acts[i].skill.effects[2].startCountPoint <= timepoint && acts[i].skill.effects[2].isactive && !acts[i].skill.effects[2].doEffStarted)
                {
                    ac = this.countSkillEffectByAction(acts[i], 3, bm, timepoint);
                    isoneactive = true;
                }
            }

            if (isoneactive)
            {
                if (ac != null && unit.id > 0)
                {
                    rtn.push(ac);
                }
            }


            //特殊：如果有全体解印，需要解除debuff并广播解印技能的onHurt消息
            if (acts[i] && acts[i].target && (acts[i].target.hero.config.id == 10410 || acts[i].target.hero.config.id == 10570 || acts[i].target.hero.config.id == 10640 || acts[i].target.hero.config.id == 10790 || acts[i].target.hero.config.id == 10810 || acts[i].target.hero.config.id == 10820 || acts[i].target.hero.config.id == 17000 || acts[i].target.hero.config.id == 17001) && acts[i].target.hasDebuff())
            {
                var jysk = acts[i].target.hasJieYin();
                if (jysk)
                {
                    acts[i].target.willJieYin = true;
                    acts[i].target.willJieYinSkillId = jysk.id
                }
            }

            //特殊：如果有单体解印，需要解除debuff并广播解印技能的onHurt消息
            if (acts[i] && acts[i].target && (acts[i].target.hero.config.id == 10830 || acts[i].target.hero.config.id == 10840 || acts[i].target.hero.config.id == 10860 || acts[i].target.hero.config.id == 10880 || acts[i].target.hero.config.id == 10900 || acts[i].target.hero.config.id == 10930 || acts[i].target.hero.config.id == 10940 || acts[i].target.hero.config.id == 10960 ||
                acts[i].target.hero.config.id == 10970 || acts[i].target.hero.config.id == 11000 || acts[i].target.hero.config.id == 11060 || acts[i].target.hero.config.id == 11020) && acts[i].target.hasDebuff())
            {
                var jysk = acts[i].target.hasJieYinDanTi();
                if (jysk) // 单体解控
                {
                    acts[i].target.willJieYin = true;
                    acts[i].target.willJieYinSkillId = jysk.id
                }
            }

            //特殊：如果有强力单体解控，需要解除debuff并广播解印技能的onHurt消息
            if (acts[i] && acts[i].target && (acts[i].target.hero.config.id == 11040 || acts[i].target.hero.config.id == 11060) && acts[i].target.hasDebuffEx())
            {
                var jysk = acts[i].target.hasJieYinDanTiEx();
                if (jysk) // 强力单体解控
                {
                    acts[i].target.willJieYin = true;
                    acts[i].target.willJieYinSkillId = jysk.id
                }
            }


            //清空已过时的技能影响。若3个效果已全部超时，则此action已完成使命，可以删除
            if (acts[i] && acts[i].skill.effects[0].doEffStarted && acts[i].skill.effects[0].removePoint <= timepoint)
            {
                acts[i].skill.effects[0].isactive = false;
                delete acts[i].skill.effects[0].limited;
                //如果是改变数值的buff，则需要相应恢复原数值
                this.resumeBuff(acts[i].target, acts[i].skill.effects[0], timepoint, acts[i].skill);
            }
            if (acts[i] && acts[i].skill.effects[1].doEffStarted && acts[i].skill.effects[1].removePoint <= timepoint)
            {
                acts[i].skill.effects[1].isactive = false;
                delete acts[i].skill.effects[1].limited;
                this.resumeBuff(acts[i].target, acts[i].skill.effects[1], timepoint, acts[i].skill);
            }
            if (acts[i] && acts[i].skill.effects[2].doEffStarted && acts[i].skill.effects[2].removePoint <= timepoint)
            {
                acts[i].skill.effects[2].isactive = false;
                delete acts[i].skill.effects[2].limited;
                this.resumeBuff(acts[i].target, acts[i].skill.effects[2], timepoint, acts[i].skill);
            }

            var delarr = null;
            if (acts[i] &&
                acts[i].skill.effects[0].isactive == false && acts[i].skill.effects[0].removePoint <= timepoint &&
                acts[i].skill.effects[1].isactive == false && acts[i].skill.effects[1].removePoint <= timepoint &&
                acts[i].skill.effects[2].isactive == false && acts[i].skill.effects[2].removePoint <= timepoint
            )
            {
                delarr = acts.splice(i, 1);
                i--;
            }

            if (delarr && delarr.length > 0)
            {
                var odelact = delarr[0];
                var thecfg = odelact.skill.config;

                //如果是跳跃技能，则重置并且跳至最近友方目标
                if (thecfg.getValByKey("arng") == SKILLARNG_JUMP)
                {

                    var delact = odelact.clone();

                    var delsk = delact.skill;
                    var delcfg = delsk.config;


                    var oldtar = delact.target;
                    if (delact.jumpAction > 0)
                    {
                        delact.jumpAction--;
                        for (var j = 0; j < delsk.effects.length; j++)
                        {
                            var eff = delsk.effects[j];
                            if (eff.startCountPoint > 0)
                            {
                                eff.isactive = true;
                                eff.doEffStarted = false;
                                eff.startCountPoint = timepoint + delcfg.getValByKey("muti_target_time");
                                eff.removePoint = 0;
                                eff.physicDmg = 0;
                                eff.magicDmg = 0;
                            }
                        }

                        var tar = delact.target;
                        var thedir = delact.jumpDirction;
                        if (thedir == 0)
                        {
                            var isagu = BattleAI.shared().isAgUnit(bm, tar);
                            thedir = isagu ? -1 : 1;
                            delact.jumpDirction = thedir;
                        }
                        var newtar = BattleAI.shared().findFriendByDirection(bm, tar, thedir);
                        if (newtar != null)
                        {
                            newtar.addBattleAction(delact);
                            delact.target = newtar;
                        } else
                        {
                            thedir = 0 - thedir;
                            delact.jumpDirction = thedir;
                            newtar = BattleAI.shared().findFriendByDirection(bm, tar, thedir);
                            if (newtar != null)
                            {
                                newtar.addBattleAction(delact);
                                delact.target = newtar;
                            }
                        }

                        EventDispatcher.shared().dispatchEvent(BattleEvent.onActionWillJump, timepoint, oldtar, delact, delcfg.getValByKey("muti_target_time"));

                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onActionWillJump, [timepoint, oldtar, delact, delcfg.getValByKey("muti_target_time")]);
                        }
                    }
                }
            }
        }

        return rtn;
    },


    /**
     * 计算action对战斗单位的影响
     * @param act
     * @param effindex
     * @param bm
     * @param timepoint
     */
    countSkillEffectByAction: function(act, effindex, bm, timepoint) {
        if (act.skill.config.id == 49221 && effindex == 3 && KawakiTimedTalent.physic(act.skill.getLevel()) <= 0) {
            act.skill.effects[2].isactive = false;
            act.skill.effects[2].removePoint = 1;
            return act;
        }
        /* KAWAKI-CU-PVD */ /* KAWAKI-CU-GAI-CHI-PHA */ // Kawaki (Cũ): 39221 Hắc Trụ Vũ+ phá vô địch trước đòn; 29223, 39223 Gai Thép gặp vô địch thì chỉ phá, đòn đó không gây sát thương
        if (effindex == 1 && act.target && act.target.id > 0 && act.actor && act.actor !== act.target &&
            act.actor.hero && act.actor.hero.config.id == 19210 &&
            (act.skill.config.id == 29223 || act.skill.config.id == 39223 || act.skill.config.id == 39221) &&
            act.target.hasDamageImmunity()) {
            act.target.removeDamageImmunityBuff();
            if (act.skill.config.id != 39221) {
                var gaiSke = act.skill.effects[0];
                gaiSke.isactive = false;
                gaiSke.physicDmg = gaiSke.magicDmg = 0;
                gaiSke.immunityType = 3;
                gaiSke.removePoint = 1;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, act.target, 3);
                if (BattleManager.shared().replaydata)
                    BattleManager.shared().replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, act.target, 3]);
                return act;
            }
        }
        var actor = act.actor;
        var sk = act.skill;
        var cfg = sk.config;
        var target = act.target;
        var ske = sk.effects[effindex - 1];
        var clayOldHp = target.id > 0 && (target._clayBombs || actor.hero && actor.hero.config.id == 10310) ? target.getHp() : 0;
        if (MuTalents.preventTarget(actor, target, sk, bm, timepoint)) {
            ske.isactive = false;
            ske.physicDmg = ske.magicDmg = 0;
            ske.removePoint = 1;
            return act;
        }
        var meiOldHp = actor.hero && actor.hero.config.id == 10450 && target.id > 0 ? target.getHp() : 0;
        var dmgpersentup = 1;
        if ((cfg.id == 47083 && (actor.getHp() <= 0 || target.getHp() <= 0 || actor.outbattle || target.outbattle)) || HakuTalentMechanics.blockCounter(act) || HakuTalentMechanics.blockFreeze(act, effindex, timepoint)) { ske.isactive = false; ske.removePoint = 1; return act; }

        var vareffect = act._meiLava ? SKILLEFFECT_MAGICDAMAGE : act._clayBlast ? SKILLEFFECT_MAGICDAMAGE : cfg.getValByKey("var_" + effindex + "_effect");
        if (effindex > 1 && HiruzenTalents.shot(cfg.id) &&
            (sk.effects[0].immunityType || !(sk.effects[0].magicDmg > 0))) {
            ske.isactive = false;
            ske.removePoint = 1;
            return act;
        }
        if (OrochimaruTalents.immune(target, timepoint) &&
            [SKILLEFFECT_PHYSICDAMAGE, SKILLEFFECT_MAGICDAMAGE, SKILLEFFECT_FIREDAMAGE, SKILLEFFECT_SHUANGSHIQUAN].indexOf(vareffect) >= 0) {
            ske.physicDmg = ske.magicDmg = 0;
            ske.immunityType = 3;
            ske.isactive = false;
            ske.removePoint = 1;
            OrochimaruTalents.event(BattleEvent.onImmunityEvent, timepoint, target, 3);
            return act;
        }
        if (cfg.id == 10380 && effindex == 1 && FourHeroTalents.selected(actor, 40382)) vareffect = SKILLEFFECT_MAGICDAMAGE;
        if (target.id > 0 && BonTuongTalents.blockControl(act, target, vareffect, timepoint)) {
            ske.isactive = false;
            ske.removePoint = 1;
            return act;
        }
        if ((timepoint < target._samehadaControlUntil && FourHeroTalents.isControl(vareffect)) ||
            (cfg.id == 40383 && (target.hasImmunity() || target.hasMagicImmunity() || timepoint < target._samehadaControlUntil))) {
            ske.isactive = false;
            ske.removePoint = 1;
            return act;
        }


        //特殊处理：伤害收集者
        if (cfg.getValByKey("type") == 2 && actor.collectDmg > 0)
        {
            //如果该招是大招，则将收集伤害泄出
            if (target.id == -1)
            {
                //如果是木桩，则将伤害泄给木桩目标
                target.collectDmg = Math.floor(actor.collectDmg);
                target.collectDmgActor = actor;
            } else
            {
                if (target.hero.config.id == 16301)
                {
                    //三尾只受1点伤害
                    actor.collectDmg = 1;
                }

                target.willKillHp = actor.collectDmg;
                target.willKillHpPoint = timepoint + _battle_runningout_split * 20;
                //累计伤害
                actor.dmgTotal += actor.collectDmg;

                if (BattleManager.shared().openlog)
                {
                    cc.log("【" + target.hero.config.name + "】受到了收集伤害：" + actor.collectDmg);
                }
            }
            actor.collectDmg = 0;
        }

        /*
         * 地板单位，则复制动作给相应目标，并且从地板列表中删除，不再计算
         */
        if (target.id == -1 && !target.isActionsCopied)
        {
            if (target.followUnit != null)
            {
                target.setCurPosition(target.followUnit.getCurPosition());
                target.followUnit = null;
            }

            BattleManager.shared().removeGroundUnit(target);
            var eg = actor.getAliveEnemy(bm, false, false);
            if (eg.length > 0)
            {
                var arng = cfg.getValByKey("arng");


                var rangeeff = 0; //蓄力增加的影响范围
                //特殊技能对目标的处理
                if (actor.skillcatagroy > 0)
                {
                    switch (actor.skillcatagroypowertype)
                    {
                        //增加伤害
                        case SKILLEFFECTPOWDERTYPE_DMAGE:
                            if (vareffect == SKILLEFFECT_PHYSICDAMAGE)
                            {
                                stat_add(ske, "physicDmg", actor.skillcatagroyappendValue);
                            } else
                            {
                                stat_add(ske, "magicDmg", actor.skillcatagroyappendValue);
                            }
                            act.dmgUpvalue = actor.skillcatagroyappendValue;
                            break;
                        //增加目标数量
                        case SKILLEFFECTPOWDERTYPE_TARGETNUM:
                            break;
                        //增加影响范围
                        case SKILLEFFECTPOWDERTYPE_DISTANCE:
                            rangeeff = actor.skillcatagroyappendValue;
                            break;
                        case SKILLEFFECTPOWDERTYPE_DMAGETIME:
                            break;
                        case SKILLEFFECTPOWDERTYPE_DMAGEPERSENT:
                            //                        if(vareffect == SKILLEFFECT_PHYSICDAMAGE){
                            //                            ske.physicDmg *= (1.0+(actor.skillcatagroyappendValue/100));
                            //                        }else{
                            //                            ske.magicDmg *= (1.0+(actor.skillcatagroyappendValue/100));
                            //                        }
                            dmgpersentup = (1.0 + (actor.skillcatagroyappendValue / 100));
                            act.dmgUpPersent = dmgpersentup;
                            break;

                    }
                }
                switch (arng)
                {
                    case SKILLARNG_AREALOCK:
                    case SKILLARNG_AREAUNLOCK:
                    case SKILLARNG_GROUNDAREA:
                    case SKILLARNG_AREADISTANCE:
                        //如果是区域，则计算当前技能能够影响哪些目标
                        var dis = cfg.getValByKey("target_range") + rangeeff;
                        for (var i = 0; i < eg.length; i++)
                        {
                            var e = eg[i];
                            var rdis = Math.floor(Math.abs(e.getCurPosition().x - target.getCurPosition().x));
                            if (rdis <= dis)
                            {
                                var na = act.clone();
                                na.target = e;
                                e.addBattleAction(na);

                                if (target.collectDmg > 0)
                                {
                                    if (e.hero.config.id == 16301)
                                    {
                                        //三尾仅受1点伤害
                                        target.collectDmg = 1;
                                    }
                                    e.willKillHp = target.collectDmg;
                                    e.willKillHpPoint = timepoint + _battle_runningout_split * 20;

                                    if (target.collectDmgActor)
                                    {
                                        target.collectDmgActor.dmgTotal += target.collectDmg;
                                    }

                                    if (BattleManager.shared().openlog)
                                    {
                                        cc.log("【" + e.hero.config.name + "】受到了收集伤害：" + target.collectDmg);
                                    }
                                }
                            }
                        }
                        break;
                    case SKILLARNG_MUTIRANDOMLOCKRPEAT:
                        //随机可重复多目标
                        var targetsAppend = new Array();
                        targetsAppend = BattleAI.shared().getRandomEnemyRepeat(bm, actor, cfg.getValByKey("lauch_num"), false, true);
                        for (var i = 0; i < targetsAppend.length; i++)
                        {
                            var na = act.clone();
                            na.skill.effects[effindex - 1].startCountPoint += (cfg.getValByKey("muti_target_time") * i + sk.castpause);
                            if (cfg.id == 29221 || cfg.id == 39221 || cfg.id == 29222 || cfg.id == 39222)
                            {
                                for (var kwk = 0; kwk < na.skill.effects.length; kwk++)
                                    if (kwk != effindex - 1 && na.skill.effects[kwk].startCountPoint)
                                        na.skill.effects[kwk].startCountPoint += (cfg.getValByKey("muti_target_time") * i + sk.castpause);
                            }
                            na.target = targetsAppend[i];
                            na.skill.effects[effindex - 1].isactive = true;
                            na.skill.effects[effindex - 1].doEffStarted = false;
                            targetsAppend[i].addBattleAction(na);

                            if (target.collectDmg > 0)
                            {
                                if (targetsAppend[i].hero.config.id == "16301")
                                {
                                    //三尾仅受1点伤害
                                    target.collectDmg = 1;
                                }

                                targetsAppend[i].willKillHp = target.collectDmg;
                                targetsAppend[i].willKillHpPoint = timepoint + _battle_runningout_split * 20;

                                if (target.collectDmgActor)
                                {
                                    target.collectDmgActor.dmgTotal += target.collectDmg;
                                }

                                if (BattleManager.shared().openlog)
                                {
                                    cc.log("【" + targetsAppend[i].hero.config.name + "】受到了收集伤害：" + target.collectDmg);
                                }
                            }
                        }
                        break;

                    case SKILLARNG_LINEAREA:
                        //移动地板单位
                        if (rangeeff > 0)
                        {
                            if (actor.getCurPosition().x < target.getCurPosition().x)
                            {
                                target.setCurPosition(cc.p(target.getCurPosition().x + rangeeff, target.getCurPosition().y));
                            } else
                            {
                                target.setCurPosition(cc.p(target.getCurPosition().x - rangeeff, target.getCurPosition().y));
                            }
                        }
                        //直线类型，目标和发起之间的目标全中
                        var dis = cfg.getValByKey("target_point") + rangeeff;
                        //移动木桩到正确的位置
                        if (target.getCurPosition().x > actor.getCurPosition().x)
                        {
                            target.getCurPosition().x = (actor.getCurPosition().x + dis);
                        } else if (target.getCurPosition().x < actor.getCurPosition().x)
                        {
                            target.getCurPosition().x = (actor.getCurPosition().x - dis);
                        } else
                        {

                        }
                        var ctarget = actor.nearlyEnemy(bm, false, true);
                        if (ctarget)
                        {
                            target.setCurPosition(ctarget.getCurPosition());
                        }
                        //发起者和木桩的方向 1 向右，-1向左
                        if (actor.getCurPosition().x < target.getCurPosition().x)
                        {
                            dir = 1;
                        } else
                        {
                            dir = -1;
                        }

                        for (var i = 0; i < eg.length; i++)
                        {
                            var e = eg[i];
                            var rdis = Math.floor(Math.abs(e.getCurPosition().x - actor.getCurPosition().x));
                            if (rdis <= dis && ((dir == 1 && e.getCurPosition().x > actor.getCurPosition().x)
                                || (dir == -1 && e.getCurPosition().x < actor.getCurPosition().x)
                            ))
                            {
                                var na = act.clone();
                                na.target = e;
                                na.skill.effects[effindex - 1].isactive = true;
                                na.skill.effects[effindex - 1].doEffStarted = false;
                                e.addBattleAction(na);


                                if (target.collectDmg > 0)
                                {
                                    if (e.hero.config.id == "16301")
                                    {
                                        //三尾仅受1点伤害
                                        target.collectDmg = 1;
                                    }
                                    e.willKillHp = target.collectDmg;
                                    e.willKillHpPoint = timepoint + _battle_runningout_split * 20;

                                    if (target.collectDmgActor)
                                    {
                                        target.collectDmgActor.dmgTotal += target.collectDmg;
                                    }

                                    if (BattleManager.shared().openlog)
                                    {
                                        cc.log("【" + e.hero.config.name + "】受到了收集伤害：" + target.collectDmg);
                                    }
                                }
                            }
                        }

                        break;
                    case SKILLARNG_ALLENEMY:
                        for (var i = 0; i < eg.length; i++)
                        {
                            var e = eg[i];
                            var na = act.clone();
                            na.target = e;
                            e.addBattleAction(na);

                            if (target.collectDmg > 0)
                            {
                                if (e.hero.config.id == "16301")
                                {
                                    //三尾仅受1点伤害
                                    target.collectDmg = 1;
                                }
                                e.willKillHp = target.collectDmg;
                                e.willKillHpPoint = timepoint + _battle_runningout_split * 20;

                                if (target.collectDmgActor)
                                {
                                    target.collectDmgActor.dmgTotal += target.collectDmg;
                                }

                                if (BattleManager.shared().openlog)
                                {
                                    cc.log("【" + e.hero.config.name + "】受到了收集伤害：" + target.collectDmg);
                                }
                            }
                        }
                        break;
                }
            }
            target.isActionsCopied = true;
            if (target.collectDmg > 0)
            {
                target.collectDmg = 0;
            }

            //计算完毕，如果是大招带来的地板目标，则清空大招数值
            if (actor.skillcatagroy > 0)
            {
                actor.resetSkillGrow();
            }
            return null;
        }


        var effval = 0;

        //技能效果值计算
        if (cfg.id < 50000 || cfg.id >= 60000)
        {
            //普通技能
            if (cfg.getValByKey("var_" + effindex + "_type") == 0)
            {
                effval = (cfg.getValByKey("var_" + effindex + "_base") + (sk.getLevel() - 1) * cfg.getValByKey("var_" + effindex + "_inc"));
            } else
            {
                effval = (cfg.getValByKey("var_" + effindex + "_base") + (sk.getLevel() - 1) * cfg.getValByKey("var_" + effindex + "_inc"));
            }
        } else
        {
            //学院技能
            effval = (Math.pow(cfg.getValByKey("var_" + effindex + "_up"), (sk.getLevel() - 1)) - 1)
                / Math.log(cfg.getValByKey("var_" + effindex + "_up")) * cfg.getValByKey("var_" + effindex + "_inc")
                + cfg.getValByKey("var_" + effindex + "_base");
        }



        //========特殊技能成长处理============
        if (cfg.id == 20134)
        {
            effval = 0;
            for (var i = 1; i <= sk.getLevel(); i++)
            {
                effval += 1 / (i + 120);
            }
            effval = Math.floor(effval * 1000) * 0.001;
            effval += cfg.getValByKey("var_" + effindex + "_base");
        }

        if (cfg.id == 20202)
        {
            effval = 0;
            for (var i = 1; i <= sk.getLevel(); i++)
            {
                effval += 100 / (i + 100);
            }
            effval = Math.floor(effval * 1000) * 0.001;
            effval += cfg.getValByKey("var_" + effindex + "_base");
        }
        //===================================

        if (cfg.id == 49221 && effindex == 2) effval = KawakiTimedTalent.chakra(sk.getLevel());
        if (cfg.id == 49221 && effindex == 3) effval = KawakiTimedTalent.physic(sk.getLevel());
        effval = HakuTalentMechanics.effectValue(sk, effindex, effval);
        effval = BonTuongTalents.effectValue(act, effindex, effval);
        var efftime = 0;
        efftime = (cfg.getValByKey("time") +
            (sk.getLevel() - 1) * cfg.getValByKey("time_inc"));
        if (HiruzenTalents.shot(cfg.id)) efftime = HiruzenTalents.duration(sk, efftime);
        if (act._meiWallTime) efftime = act._meiWallTime;


        //免疫效果
        var imm = false;


        //========特殊技能成长处理(时间效果)============
        if (cfg.id == 20201)
        {
            efftime = 0;
            for (var i = 1; i <= sk.getLevel(); i++)
            {
                efftime += 10000 / (i + 120);
            }

            efftime += cfg.getValByKey("time");

            efftime = Math.floor(efftime * 100) * 0.01;
        }
        //===================================


        //判断是否是多次伤害
        if (effindex == 1 && (
            vareffect != SKILLEFFECT_PHYSICDMGPERTIME &&
            vareffect != SKILLEFFECT_MAGICDMGPERTIME &&
            vareffect != SKILLEFFECT_POWERPERTIME
        ) &&
            !act.isCopyAction && cfg.getValByKey("dam_times") > 1)
        {
            var cptimes = cfg.getValByKey("dam_times") - 1;

            var timesplit = 0;
            var timeaddtion = 0;
            var tsarr = [];
            if (isNaN(cfg.getValByKey("mutidam_time")))
            {
                tsarr = cfg.getValByKey("mutidam_time").split("\/");
            } else
            {
                timesplit = cfg.getValByKey("mutidam_time");
            }

            for (var i = 0; i < cptimes; i++)
            {
                var cpa = act.clone();

                if (tsarr.length > 0)
                {
                    timeaddtion += parseInt(tsarr[i]);
                }
                //仅在计算第一个effect的时候复制，因此需要计算3个effect的时间
                cpa.skill.effects[0].startCountPoint = ske.startCountPoint +
                    (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));
                cpa.skill.effects[1].startCountPoint = ske.startCountPoint +
                    (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));
                cpa.skill.effects[2].startCountPoint = ske.startCountPoint +
                    (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));

                if (cpa.skill.effects[0].removePoint > 0)
                {
                    cpa.skill.effects[0].removePoint = ske.removePoint +
                        (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));
                }
                if (cpa.skill.effects[1].removePoint > 0)
                {
                    cpa.skill.effects[1].removePoint = ske.removePoint +
                        (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));
                }
                if (cpa.skill.effects[2].removePoint > 0)
                {
                    cpa.skill.effects[2].removePoint = ske.removePoint +
                        (tsarr.length > 0 ? (timeaddtion) : (timesplit * (i + 1)));
                }

                cpa.skill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                cpa.skill.effects[0].isactive = true;
                cpa.skill.effects[0].doEffStarted = false;
                cpa.skill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                cpa.skill.effects[1].isactive = true;
                cpa.skill.effects[1].doEffStarted = false;
                cpa.skill.effects[2].buffStatus = cfg.getValByKey("var_3_effect");
                cpa.skill.effects[2].isactive = true;
                cpa.skill.effects[2].doEffStarted = false;


                //特殊处理，如果是以下ID,仅在最后一个拷贝放置第三个SkillEffect
                if (cfg.id == 20341 && i < (cptimes - 1))
                {
                    act.skill.effects[2] = BattleSkillEffect.newOneUnit();
                    cpa.skill.effects[2] = BattleSkillEffect.newOneUnit();
                }

                cpa._leeCast = act._leeCast;
                if (cpa._leeCast) {
                    cpa._leeCast.lastHit = Math.max(cpa._leeCast.lastHit, cpa.skill.effects[0].startCountPoint);
                }
                cpa.isCopyAction = true;
                target.addBattleAction(cpa);
            }
        }


        //特殊处理（20421色诱术对女角色无效）
        if (sk.config.id == 20421)
        {
            if (vareffect == SKILLEFFECT_CHARM && target.isFemale())
            {
                vareffect = SKILLEFFECT_PHYSICDAMAGE;
                efftime = 0;
            }
        }



        var vlske = actor.hasValueLimit();
        var acthasvl = null;
        if (vlske && vareffect != SKILLEFFECT_PHYSICDAMAGE && sk.config.id != 20453)
        {
            //当有数值抑制buff时，数字减少
            if (vlske.buffEffVal2 == 0)
            {
                effval += vlske.buffEffVal;
                acthasvl = { "t": 0, "v": vlske.buffEffVal };
            } else
            {
                effval = effval * (1 + vlske.buffEffVal);
                acthasvl = { "t": 1, "v": (1 + vlske.buffEffVal) };
            }
        }

        //无效效果
        if (vareffect == 0)
        {

        }
        //物伤
        else if (vareffect == SKILLEFFECT_PHYSICDAMAGE)
        {
            ske.buffStatus = SKILLEFFECT_PHYSICDAMAGE;

            var isshanbi = false;
            //检查目标是否闪避的buff，有则闪避
            var ske5 = target.hasShanbi();
            isshanbi = LeeTalents.dodge(target, timepoint);
            if (isshanbi === null) {
                isshanbi = FourHeroTalents.dodge(target, ske5, timepoint);
            }

            if (isshanbi && !hasKawakiKarma(actor))
            {
                LeeTalents.counter(this, act, timepoint, bm);
                ske.physicDmg = 0;
                ske.immunityType = 6;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 6);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 6]);
                }
            } else
            {

                var apd = LeeTalents.attack(actor);
                if (acthasvl)
                {
                    if (acthasvl.t == 0)
                    {
                        apd += acthasvl.v;
                    } else
                    {
                        apd *= acthasvl.v;
                    }
                }
                if (cfg.getValByKey("var_" + effindex + "_type") == 0)
                {
                    stat_add(ske, "physicDmg", (apd + actor.physicDmgAppendOnlyABattle + effval) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times")));
                } else if (cfg.getValByKey("var_" + effindex + "_type") == 1)
                {
                    stat_add(ske, "physicDmg", (apd * effval + actor.physicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times")));
                }

                stat_add(ske, "physicDmg", act.dmgUpvalue);
                stat_add(ske, "physicDmg", act.dmgUpPersent * ske.physicDmg - ske.physicDmg);

                var statRaw = ske.physicDmg;
                ske.physicDmg -= Math.max(target.physicDef, 0) * (cfg.id == 39222 ? 0.2 : 1) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                var statBase = ske.physicDmg;
                if (ske.physicDmg <= 0)
                {
                    ske.physicDmg = 1;
                }
                //检查物免buff
                var pcObj = this.physicBuffCounter(actor, target, bm, timepoint, ske.physicDmg);
                var statBefore = ske.physicDmg;
                var pc = pcObj.v;

                var cancrit = cfg.id != 47083 && this.canCrit(actor, actor.physicCirt * 100, true);

                if (pc == -1)
                {
                    //物理免疫
                    ske.physicDmg = 0;
                    ske.immunityType = 1;
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 1);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 1]);
                    }
                } else if (pc == -2)
                {
                    //无敌
                    ske.physicDmg = 0;
                    ske.immunityType = 3;
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 3);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 3]);
                    }
                } else
                {

                    //计算最终伤害（物理伤害 - （ 物理防御 + 物理防御加成 + 物理免伤））
                    if (pcObj.n)
                    {
                        ske.physicDmg -= (pc) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                    } else
                    {
                        ske.physicDmg -= pc;
                    }
                    BattleStats.blocked(act, target, false, statRaw, statBase, statBefore, ske.physicDmg, pcObj.a);

                    //如果物防大于伤害，则仅造成1点伤害
                    if (ske.physicDmg < 1 && !target.allxishou)
                    {
                        ske.physicDmg = 1;
                    }

                    if (target.allxishou == true)
                    {
                        ske.physicDmg = 0;
                        target.allxishou = false;
                    }

                    var leeCrit = LeeTalents.critical(act, ske.physicDmg, timepoint);
                    if (cancrit || leeCrit)
                    {
                        stat_add(ske, "physicDmg", (1 + FourHeroTalents.gemRate(actor, 60600) * 0.01) * ske.physicDmg);
                        if (leeCrit) stat_add(ske, "physicDmg", ske.physicDmg * leeCrit);
                        ske.isCritHit = true;
                    }
                }

                HakuTalentMechanics.amplify(actor, ske, timepoint);
                var dmgtoheal = false;
                //检查目标是否有伤转回复的buff，有则免伤且回复相应血量
                var ske4 = target.hasDmgToHeal();
                if (ske4 != null)
                {
                    //有伤转回复
                    var rdn = target.getRdn(100);
                    if (rdn <= ske4.buffEffVal2)
                    {
                        dmgtoheal = true;
                    }
                }


                //检查血伤是否超过10%，是则打断该角色正在施法的技能,并使角色进入受创硬直 (蓄力状态不受打断）
                if (ske.physicDmg > target.getMaxHp() / 15 && !dmgtoheal)
                {
                    //伤害不再打断技能
                    //            this.breakCast(bm,target,timepoint,act);
                    target.stiffpoint = timepoint + STIFFTIME;
                }



                //检查目标是否有反伤buff，有则需要给施法者也造成伤害
                var ske2 = target.hasFeedBack();
                if (ske2 != null)
                {
                    //有反伤，给施法者反弹
                    var dmg = 0;
                    if (ske2.buffEffVal2 == 0)
                    {
                        dmg = ske2.buffEffVal;
                    } else
                    {
                        dmg = ske2.buffEffVal * ske.physicDmg;
                    }
                    dmg = Math.floor(dmg);
                    ske.feedbackDmg = dmg;
                    ske.feedbackTarget = actor;
                    //特殊：猴子和三尾只被反弹1点伤害
                    if (actor.hero.config.id == 15281 || actor.hero.config.id == 16301)
                    {
                        dmg = 1;
                    }
                    if (dmg > 0)
                    {
                        //检查被反者是否有伤转回buff
                        var isadth = false;
                        var fsske = actor.hasDmgToHeal();
                        if (fsske != null)
                        {
                            var ardn = actor.getRdn(100);
                            if (ardn <= fsske.buffEffVal2)
                            {
                                isadth = true;
                            }
                        }
                        if (isadth)
                        {
                            var realheal = actor.healHp(dmg * fsske.buffEffVal);
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, -Math.floor(realheal));

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, -Math.floor(realheal)]);
                            }

                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" + actor.getCurPosition().x + ",y:" + actor.getCurPosition().y + ")】受到了 ==" + realheal + "== 点治疗");
                            }
                        } else
                        {

                            actor.killHp(dmg);

                            //检查目标是否有不死
                            if (actor.getHp() <= 0)
                            {
                                this.undeadActive(actor, timepoint);
                            }

                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, Math.floor(dmg));

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, Math.floor(dmg)]);
                            }


                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" + actor.getCurPosition().x + ",y:" + actor.getCurPosition().y + ")】受到了 ==" + Math.abs(dmg) + "== 点伤害");
                            }


                        }

                    }
                }

                //检查目标是否有共生buff，有则需要共生目标也造成伤害
                var ske3 = target.hasDmgCopy();
                if (ske3 != null)
                {
                    //有共生，复制伤害给目标
                    var dmg = 0;
                    if (ske3.buffEffVal2 == 0)
                    {
                        dmg = ske3.buffEffVal;
                    } else
                    {
                        dmg = ske3.buffEffVal * ske.physicDmg;
                    }
                    dmg = Math.floor(dmg);
                    ske.feedbackDmg = dmg;
                    ske.feedbackTarget = ske3.feedbackTarget;
                    if (dmg > 0 && ske.feedbackTarget)
                    {
                        //特殊：三尾仅受1点共生伤害
                        if (ske.feedbackTarget.hero.config.id == 16301)
                        {
                            dmg = 1;
                        }

                        //检查被反者是否有伤转回buff
                        var isadth = false;
                        var gschkske = ske.feedbackTarget.hasDmgToHeal();
                        if (gschkske != null)
                        {
                            var ardn = ske.feedbackTarget.getRdn(100);
                            if (ardn <= gschkske.buffEffVal2)
                            {
                                isadth = true;
                            }
                        }
                        if (isadth)
                        {
                            var realheal = ske.feedbackTarget.healHp(dmg * gschkske.buffEffVal);
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, ske.feedbackTarget, -Math.floor(realheal));

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, ske.feedbackTarget, -Math.floor(realheal)]);
                            }
                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + ske.feedbackTarget.hero.config.name + "(id:" + ske.feedbackTarget.id + ",x:" +
                                    ske.feedbackTarget.getCurPosition().x + ",y:" + ske.feedbackTarget.getCurPosition().y + ")】受到了 ==" + (realheal) + "== 点治疗");
                            }
                        } else
                        {
                            if (ske.feedbackTarget.getHp() > 0)
                            {
                                ske.feedbackTarget.killHp(dmg);
                                if (ske.feedbackTarget.getHp() <= 0)
                                {
                                    this.undeadActive(ske.feedbackTarget, timepoint);
                                }

                                EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, ske.feedbackTarget, Math.floor(dmg));

                                var bmg = BattleManager.shared();
                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, ske.feedbackTarget, Math.floor(dmg)]);
                                }
                                if (bmg && bmg.openlog)
                                {
                                    cc.log("[" + timepoint + "] >>【" + ske.feedbackTarget.hero.config.name + "(id:" + ske.feedbackTarget.id + ",x:" +
                                        ske.feedbackTarget.getCurPosition().x + ",y:" + ske.feedbackTarget.getCurPosition().y + ")】受到了 ==" + (dmg) + "== 点共生伤害");
                                }
                            }
                        }

                    }
                }

                //检查施法者是否有伤害加成
                var appenddmg = actor.hasDamageAppend();
                if (appenddmg && pc != -2)
                {
                    if (target.hero.config.id == "16301")
                    {
                        //三尾仅受1点伤害
                        appenddmg.buffEffVal = 1;
                    }
                    target.willKillHp = appenddmg.buffEffVal;
                    target.willKillHpPoint = timepoint + _battle_runningout_split * 20;

                    actor.dmgTotal += appenddmg.buffEffVal;
                }

                var appendPowerdmg = actor.hasPowerAppend();
                if (appendPowerdmg && pc != -2)
                {
                    target.willAddPower = appendPowerdmg.buffEffVal;
                    target.willAddPowerPoint = timepoint + _battle_runningout_split * 20;

                    //特殊：宁次八卦六十四掌打蓝效果需要0.4系数
                    if (cfg.id == 20221)
                    {
                        target.willAddPower *= 0.4;
                    }
                }


                //ske.physicDmg += appenddmg;

                //计算被影响后血量,如果有伤转回复则回复
                if (dmgtoheal)
                {
                    var realheal = target.healHp(ske.physicDmg * ske4.buffEffVal);
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, target, -Math.floor(realheal));


                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, target, -Math.floor(realheal)]);
                    }
                    if (bmg && bmg.openlog)
                    {
                        cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "(id:" + target.id + ",x:" +
                            target.getCurPosition().x + ",y:" + target.getCurPosition().y + ")】将 ==" + (realheal) + "== 伤害转化为治疗");
                    }

                    ske.physicDmg = 0;
                } else
                {
                    if (target.hero.config.id == 16301 && ske.physicDmg > 0) { ske.physicDmg = 1; }
                    if (timepoint < actor._snakeSageDamageUntil) stat_add(ske, "physicDmg", ske.physicDmg * actor._snakeSageDamage);
                    var statGuard = ske.physicDmg;
                    ske.physicDmg = BonTuongTalents.guard(target, ske.physicDmg, act, timepoint);
                    BattleStats.guard(target, statGuard, ske.physicDmg, timepoint);
                    FourHeroTalents.directDamage(target, ske.physicDmg, act, timepoint);

                    //检查目标是否有伤害收集，有则收集之
                    var dc = target.hasDmgCollecter();
                    if (dc)
                    {
                        var fval = 0;
                        if (dc.buffEffVal2 == 0)
                        {
                            fval = dc.buffEffVal;
                        } else
                        {
                            fval = ske.physicDmg * dc.buffEffVal;
                        }
                        fval = Math.floor(Math.abs(fval));
                        target.collectDmg += fval;

                        EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 4);
                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 4]);
                        }
                    }

                    //检查目标是否有不死
                    if (target.getHp() <= 0)
                    {
                        this.undeadActive(target, timepoint);
                    }

                    //检查施法者是否有吸血buff
                    var vske = actor.hasVampire();
                    if (vske != null)
                    {
                        var vheal = ske.physicDmg * (vske.buffEffVal);
                        var realheal = actor.healHp(vheal);
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, -Math.floor(realheal));

                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, -Math.floor(realheal)]);
                        }

                        if (bmg && bmg.openlog)
                        {
                            cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" +
                                actor.getCurPosition().x + ",y:" + actor.getCurPosition().y + ")】受到了 ==" + (realheal) + "== 点治疗");
                        }
                    }


                    //检查目标是否有医疗查克拉，有则将伤害转治疗平均分给队友
                    var mhske = target.hasMagicHeal();
                    if (mhske != null)
                    {
                        var alldmg = ske.physicDmg * mhske.buffEffVal;
                        var friends = target.getAliveFriends(bm);
                        BattleAI.shared().removeUnit(friends, target);

                        if (friends.length > 0)
                        {
                            //特殊处理：香磷的技能，当此效果触发时，发动技能20355
                            var linkaction = new BattleAction();
                            linkaction.casterAction = true;
                            linkaction.actor = target;
                            var tgr = friends.slice(0);
                            linkaction.target = tgr[0];
                            tgr.splice(0, 1);
                            if (tgr.length > 0)
                            {
                                linkaction.appendTargets = tgr;
                            }
                            linkaction.skill = target.findSkillByConfigId(20355);
                            linkaction.skill.effects[0].buffStatus = SKILLEFFECT_HEAL;
                            linkaction.skill.effects[0].isactive = true;
                            linkaction.skill.effects[0].startCountPoint = timepoint;
                            linkaction.skill.effects[0].removePoint = 0;
                            linkaction.skill.effects[0].doEffStarted = false;
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onCast, timepoint, target, linkaction);
                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onCast, [timepoint, target, linkaction]);
                            }

                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >> 【" + target.hero.config.name + "(id:" + target.id + ",x:" + target.getCurPosition().x + ",y:" +
                                    target.getCurPosition().y + ")】施放了链接法术 - " + linkaction.skill.config.name);
                            }


                            if (friends.length > 0)
                            {
                                var healnum = Math.floor(alldmg / friends.length);
                                for (var i = 0; i < friends.length; i++)
                                {
                                    if (friends[i] == target)
                                    {
                                        continue;
                                    }
                                    var lacti = linkaction.clone();
                                    lacti.casterAction = false;
                                    lacti.target = friends[i];
                                    lacti.skill.effects[0].heal = healnum;
                                    linkaction.skill.effects[0].startCountPoint = timepoint
                                        + this.getSkillDelayDamtime(target, friends[i], lacti.skill.config);
                                    friends[i].addBattleAction(lacti);
                                }
                            }
                        }

                    }


                    //检查是否有死亡加攻buff
                    if (target.getHp() <= 0)
                    {
                        var agroup = actor.getAliveFriends(bm);
                        for (var i = 0; i < agroup.length; i++)
                        {
                            var ele = agroup[i];
                            if (ele.getHp() <= 0)
                            {
                                continue;
                            }
                            var dmk = ele.hasDMGupWhenKill();
                            if (dmk != null)
                            {
                                ele.physicDmgAppendOnlyABattle += dmk.buffEffVal;
                            }
                        }
                    }
                }
            }
        }

        //法伤 或 火伤 或 双狮拳（将查克拉作为附加伤害的技能）
        else if (vareffect == SKILLEFFECT_MAGICDAMAGE ||
            vareffect == SKILLEFFECT_FIREDAMAGE ||
            vareffect == SKILLEFFECT_SHUANGSHIQUAN
        )
        {
            ske.buffStatus = vareffect;


            var isshanbi = false;
            //检查目标是否闪避的buff，有则闪避
            var skeshanbi = target.hasShanbi();
            isshanbi = LeeTalents.dodge(target, timepoint);
            if (isshanbi === null) {
                isshanbi = FourHeroTalents.dodge(target, skeshanbi, timepoint);
            }

            if (isshanbi && !hasKawakiKarma(actor))
            {
                LeeTalents.counter(this, act, timepoint, bm);
                ske.magicDmg = 0;
                ske.immunityType = 6;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 6);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 6]);
                }
            } else
            {

                var amd = actor.magicDmg;
                // if (acthasvl)
                // {
                //     if (acthasvl.t == 0)
                //     {
                //         amd += acthasvl.v;
                //     } else
                //     {
                //         amd *= acthasvl.v;
                //     }
                // }
                //特殊处理：双狮拳
                if (ske.buffStatus == SKILLEFFECT_SHUANGSHIQUAN)
                {
                    stat_add(ske, "magicDmg", (amd + actor.getPower() * (effval) + effval + actor.magicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times")));
                    ske.buffEffVal = effval;
                } else
                {
                    if (cfg.getValByKey("var_" + effindex + "_type") == 0)
                    {
                        stat_add(ske, "magicDmg", (amd + effval + actor.magicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times")));
                    } else if (cfg.getValByKey("var_" + effindex + "_type") == 1)
                    {
                        stat_add(ske, "magicDmg", (amd * effval + actor.magicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times")));
                    }
                }



                //特殊处理，三代的技能20417发动后，需要额外发一招 20418
                if (cfg.id == 20417 && effindex == 1)
                {
                    var lskill = new Skill(Config.skill[20418]);
                    lskill.setLevel(sk.getLevel());
                    var linkaction = new BattleAction();
                    linkaction.casterAction = false;
                    linkaction.actor = actor;
                    var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                    if (tobj.t.id == -1)
                    {
                        linkaction.target = target;
                        target.addBattleAction(linkaction)
                    } else
                    {
                        linkaction.target = tobj.t;
                        tobj.t.addBattleAction(linkaction);
                    }
                    var leffv = 0;
                    if (lskill.config.getValByKey("var_1_type") == 0)
                    {
                        leffv = (lskill.config.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                    } else
                    {
                        leffv = (cfg.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                    }
                    var leffv2 = 0;
                    if (lskill.config.getValByKey("var_2_type") == 0)
                    {
                        leffv2 = (lskill.config.getValByKey("var_2_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                    } else
                    {
                        leffv2 = (cfg.getValByKey("var_2_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"))
                    }
                    lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                    lskill.effects[0].startCountPoint = timepoint;
                    lskill.effects[0].removePoint = 0;
                    lskill.effects[0].isactive = true;
                    lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                    lskill.effects[0].buffEffVal = leffv;
                    lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                    lskill.effects[1].startCountPoint = timepoint;
                    lskill.effects[1].removePoint = 0;
                    lskill.effects[1].isactive = true;
                    lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                    lskill.effects[1].buffEffVal = leffv2;

                    linkaction.skill = lskill;
                }


                //特殊处理：木叶丸技能20423触发的时候，额外触发20425
                if (cfg.id == 20423 && effindex == 1)
                {
                    var lskill = new Skill(Config.skill[20425]);
                    lskill.setLevel(sk.getLevel());
                    var linkaction = new BattleAction();
                    linkaction.casterAction = false;
                    linkaction.actor = actor;
                    var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                    if (tobj.t.id == -1)
                    {
                        linkaction.target = target;
                        target.addBattleAction(linkaction)
                    } else
                    {
                        linkaction.target = tobj.t;
                        tobj.t.addBattleAction(linkaction);
                    }
                    var leffv = 0;
                    if (lskill.config.getValByKey("var_1_type") == 0)
                    {
                        leffv = (lskill.config.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                    } else
                    {
                        leffv = (cfg.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                    }
                    var leffv2 = 0;
                    if (lskill.config.getValByKey("var_2_type") == 0)
                    {
                        leffv2 = (lskill.config.getValByKey("var_2_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                    } else
                    {
                        leffv2 = (cfg.getValByKey("var_2_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"))
                    }
                    lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                    lskill.effects[0].startCountPoint = timepoint;
                    lskill.effects[0].removePoint = 0;
                    lskill.effects[0].isactive = true;
                    lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                    lskill.effects[0].buffEffVal = leffv;
                    lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                    lskill.effects[1].startCountPoint = timepoint;
                    lskill.effects[1].removePoint = 0;
                    lskill.effects[1].isactive = true;
                    lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                    lskill.effects[1].buffEffVal = leffv2;

                    linkaction.skill = lskill;
                }


                //特殊处理：佐助技能20031触发的时候，额外触发20035
                if (cfg.id == 20031 && effindex == 1 && Config.skill[20035])
                {
                    var lskill = new Skill(Config.skill[20035]);
                    lskill.setLevel(sk.getLevel());
                    var linkaction = new BattleAction();
                    linkaction.casterAction = false;
                    linkaction.actor = actor;
                    var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                    if (tobj.t.id == -1)
                    {
                        linkaction.target = tobj.t;
                        tobj.t.addBattleAction(linkaction);
                        var bmg = BattleManager.shared();
                        if (bmg)
                        {
                            bmg.groundGrounp.push(tobj.t);
                        }
                    } else
                    {
                        linkaction.target = tobj.t;
                        tobj.t.addBattleAction(linkaction);
                    }
                    var leffv = 0;
                    if (lskill.config.getValByKey("var_1_type") == 0)
                    {
                        leffv = (lskill.config.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                    } else
                    {
                        leffv = (cfg.getValByKey("var_1_base") +
                            (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                    }
                    lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                    lskill.effects[0].startCountPoint = timepoint;
                    lskill.effects[0].removePoint = 0;
                    lskill.effects[0].isactive = true;
                    lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                    lskill.effects[0].buffEffVal = leffv;

                    linkaction.skill = lskill;
                }


                //特殊处理：山椒鱼半藏20481触发时，将计算debuff累加伤害
                if (cfg.id == 20481 && effindex == 1)
                {
                    var lethallv = target.hasLethal(SKILLEFFECT_LETHAL);
                    if (lethallv > 0)
                    {
                        ske.magicDmg = ske.magicDmg * (lethallv / 2 + 1);
                        //移除目标的debuff
                        target.removeLethalBuff();
                    }
                }

                stat_add(ske, "magicDmg", act.dmgUpvalue);
                stat_add(ske, "magicDmg", act.dmgUpPersent * ske.magicDmg - ske.magicDmg);
                if (act._meiLava) ske.magicDmg = act._meiLava;
                if (act._clayBlast) ske.magicDmg = act._clayBlast.damage;


                var statRaw = ske.magicDmg;
                ske.magicDmg -= Math.max(target.magicDef, 0) * (cfg.id == 39223 ? 0.2 : 1) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                var statBase = ske.magicDmg;

                if(acthasvl)
                {
                    if (acthasvl.t == 0)
                    {
                        ske.magicDmg += acthasvl.v;
                    } else
                    {
                        ske.magicDmg *= acthasvl.v;
                    }
                }

                if (ske.magicDmg <= 0)
                {
                    ske.magicDmg = 1;
                }
                //检查魔免buff
                var mcObj = this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg);
                var statBefore = ske.magicDmg;
                var mc = HiruzenTalents.shot(cfg.id) && mcObj === 0 ? 0 : act._meiLava && mcObj === 0 ? 0 : (act._clayBlast || cfg.id == 47603) && mcObj === 0 ? 0 : mcObj.v;
                var cancrit = !HiruzenTalents.shot(cfg.id) && (!act._meiLava && (cfg.id == 47603 || !act._clayBlast && this.canCrit(actor, actor.magicCirt * 100, false)));

                if (mc == -1)
                {
                    ske.magicDmg = 0;
                    ske.immunityType = 2;
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                    }

                } else if (mc == -2)
                {
                    ske.magicDmg = 0;
                    ske.immunityType = 3;
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 3);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 3]);
                    }
                } else
                {
                    //计算最终伤害（魔法伤害-魔法防御）
                    if (mcObj.n)
                    {
                        ske.magicDmg -= (mc) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                    } else
                    {
                        ske.magicDmg -= mc;
                    }
                    BattleStats.blocked(act, target, true, statRaw, statBase, statBefore, ske.magicDmg, mcObj.a);
                    if (vareffect == SKILLEFFECT_FIREDAMAGE)
                    {
                        //如果有点燃buff，则伤害加倍
                        if (target.hasFiredBuff())
                        {
                            stat_add(ske, "magicDmg", (1 + FourHeroTalents.gemRate(actor, 60600) * 0.01) * ske.magicDmg);
                        }
                    }
                    //如果魔防大于伤害，则仅造成1点伤害
                    if (ske.magicDmg < 1 && !target.allxishou)
                    {
                        ske.magicDmg = 1;
                    }

                    if (target.allxishou)
                    {
                        ske.magicDmg = 0;
                        target.allxishou = false;
                    }

                    var leeCrit = LeeTalents.critical(act, ske.magicDmg, timepoint);
                    if (cancrit || leeCrit)
                    {
                        stat_add(ske, "magicDmg", 2 * ske.magicDmg - ske.magicDmg);
                        if (leeCrit) stat_add(ske, "magicDmg", ske.magicDmg * leeCrit);
                        ske.isCritHit = true;
                    }
                }

                HakuTalentMechanics.amplify(actor, ske, timepoint);
                var dmgtoheal = false;
                //检查目标是否有伤转回复的buff，有则免伤且回复相应血量
                var ske4 = target.hasDmgToHeal();
                if (ske4 != null)
                {
                    //有伤转回复
                    var rdn = target.getRdn(100);
                    if (rdn <= ske4.buffEffVal2)
                    {
                        dmgtoheal = true;
                    }
                }



                //检查血伤是否超过10%，是则打断该角色正在施法的技能，并使角色进入硬直状态
                if (ske.magicDmg > target.getMaxHp() / 15 && !dmgtoheal)
                {
                    //伤害不再打断技能
                    //            this.breakCast(bm,target,timepoint,act);
                    target.stiffpoint = timepoint + STIFFTIME;
                }

                //检查目标是否有反伤buff，有则需要给施法者也造成伤害
                var ske2 = target.hasFeedBack();
                if (ske2 != null)
                {
                    //有反伤，给施法者反弹
                    var dmg = 0;
                    if (ske2.buffEffVal2 == 0)
                    {
                        dmg = ske2.buffEffVal;
                    } else
                    {
                        dmg = ske2.buffEffVal * ske.magicDmg;
                    }
                    dmg = Math.floor(dmg);
                    ske.feedbackDmg = dmg;
                    ske.feedbackTarget = actor;
                    //特殊：猴子和三尾只被反弹1点伤害
                    if (actor.hero.config.id == 15281 || actor.hero.config.id == 16301)
                    {
                        dmg = 1;
                    }
                    if (dmg > 0)
                    {
                        //检查被反者是否有伤转回buff
                        var isadth = false;
                        var fsske = actor.hasDmgToHeal();
                        if (fsske != null)
                        {
                            var ardn = actor.getRdn(100);
                            if (ardn <= fsske.buffEffVal2)
                            {
                                isadth = true;
                            }
                        }
                        if (isadth)
                        {
                            var realheal = actor.healHp(dmg * fsske.buffEffVal);
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, -Math.floor(realheal));


                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, -Math.floor(realheal)]);
                            }
                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" +
                                    actor.getCurPosition().x + ",y:" + actor.getCurPosition().y + ")】受到了 ==" + (realheal) + "== 点治疗");
                            }
                        } else
                        {
                            actor.killHp(dmg);
                            if (actor.getHp() <= 0)
                            {
                                this.undeadActive(actor, timepoint);
                            }

                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, Math.floor(dmg));

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, Math.floor(dmg)]);
                            }

                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" +
                                    actor.getCurPosition().x + ",y:" + actor.getCurPosition().y + ")】受到了 ==" + (dmg) + "== 点伤害");
                            }

                        }

                    }
                }

                //检查目标是否有共生buff，有则需要共生目标也造成伤害
                var ske3 = target.hasDmgCopy();
                if (ske3 != null)
                {
                    //有共生，复制伤害给目标
                    var dmg = 0;
                    if (ske3.buffEffVal2 == 0)
                    {
                        dmg = ske3.buffEffVal;
                    } else
                    {
                        dmg = ske3.buffEffVal * ske.magicDmg;
                    }
                    dmg = Math.floor(dmg);
                    ske.feedbackDmg = dmg;
                    ske.feedbackTarget = ske3.feedbackTarget;
                    if (dmg > 0 && ske.feedbackTarget)
                    {
                        //特殊：三尾仅受1点共生伤害
                        if (ske.feedbackTarget.hero.config.id == 16301)
                        {
                            dmg = 1;
                        }

                        //检查被反者是否有伤转回buff
                        var isadth = false;
                        var gschkske = ske.feedbackTarget.hasDmgToHeal();
                        if (gschkske != null)
                        {
                            var ardn = ske.feedbackTarget.getRdn(100);
                            if (ardn <= gschkske.buffEffVal2)
                            {
                                isadth = true;
                            }
                        }
                        if (isadth)
                        {
                            var realheal = ske.feedbackTarget.healHp(dmg * gschkske.buffEffVal);
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, ske.feedbackTarget, -Math.floor(realheal));

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, ske.feedbackTarget, -Math.floor(realheal)]);
                            }
                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >>【" + ske.feedbackTarget.hero.config.name + "(id:" + ske.feedbackTarget.id + ",x:" +
                                    ske.feedbackTarget.getCurPosition().x + ",y:" + ske.feedbackTarget.getCurPosition().y + ")】受到了 ==" + (realheal) + "== 点治疗");
                            }
                        } else
                        {
                            if (ske.feedbackTarget.getHp() > 0)
                            {
                                ske.feedbackTarget.killHp(dmg);
                                //检查目标是否有不死
                                if (ske.feedbackTarget.getHp() <= 0)
                                {
                                    this.undeadActive(ske.feedbackTarget, timepoint);
                                }

                                EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, ske.feedbackTarget, Math.floor(dmg));

                                var bmg = BattleManager.shared();
                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, ske.feedbackTarget, Math.floor(dmg)]);
                                }
                                if (bmg && bmg.openlog)
                                {
                                    cc.log("[" + timepoint + "] >>【" + ske.feedbackTarget.hero.config.name + "(id:" + ske.feedbackTarget.id + ",x:" +
                                        ske.feedbackTarget.getCurPosition().x + ",y:" + ske.feedbackTarget.getCurPosition().y + ")】受到了 ==" + ((dmg)) + "== 点共生伤害");
                                }
                            }
                        }

                    }
                }


                //检查施法者是否有伤害加成
                var appenddmg = actor.hasDamageAppend();
                if (appenddmg && mc != -2)
                {
                    if (target.hero.config.id == "16301")
                    {
                        //三尾仅受1点伤害
                        appenddmg.buffEffVal = 1;
                    }
                    target.willKillHp = appenddmg.buffEffVal;
                    target.willKillHpPoint = timepoint + _battle_runningout_split * 20;

                    actor.dmgTotal += appenddmg.buffEffVal;
                }

                var appendPowerdmg = actor.hasPowerAppend();
                if (appendPowerdmg && mc != -2 && mc != -1)
                {
                    target.willAddPower = appendPowerdmg.buffEffVal;
                    target.willAddPowerPoint = timepoint + _battle_runningout_split * 20;

                    //特殊：宁次八卦六十四掌打蓝效果需要0.4系数
                    if (cfg.id == 20221)
                    {
                        target.willAddPower *= 0.4;
                    }
                }


                //            ske.magicDmg += appenddmg;

                //计算血量
                if (dmgtoheal)
                {
                    var realheal = target.healHp(ske.magicDmg);
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, target, -Math.floor(realheal));

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, target, -Math.floor(realheal)]);
                    }
                    if (bmg && bmg.openlog)
                    {
                        cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "(id:" + target.id + ",x:" +
                            target.getCurPosition().x + ",y:" + target.getCurPosition().y + ")】将 ==" + (realheal) + "== 伤害转化为治疗");
                    }

                    ske.magicDmg = 0;
                } else
                {
                    //特殊处理：迪达拉自爆技能（当技能id为20311时，判断actor血量是否小于等于10%，是则提高50%的伤害(标志位)，并且在动作完成时杀死迪达拉）
                    if (sk.config.id == 20315)
                    {
                        if (act.explodeMode)
                        {
                            stat_add(ske, "magicDmg", 1.5 * ske.magicDmg - ske.magicDmg);
                            if (actor.getHp() > 0)
                            {
                                actor.setHp(0);
                                EventDispatcher.shared().dispatchEvent(BattleEvent.killCalledUnit, actor);
                                var bmg = BattleManager.shared();
                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.killCalledUnit, [actor]);
                                }
                            }
                        }
                    }


                    if (target.hero.config.id == 16301 && ske.magicDmg > 0) { ske.magicDmg = 1; }
                    if (timepoint < actor._snakeSageDamageUntil) stat_add(ske, "magicDmg", ske.magicDmg * actor._snakeSageDamage);
                    if (vareffect == SKILLEFFECT_MAGICDAMAGE && cfg.getValByKey("type") != SKILLTYPE_PASSIVE) FourHeroTalents.waterBonus(act, ske, timepoint, bm);
                    if (act._clayBlast) ske.magicDmg = Math.min(ske.magicDmg, act._clayBlast.damage);
                    var statGuard = ske.magicDmg;
                    ske.magicDmg = BonTuongTalents.guard(target, ske.magicDmg, act, timepoint);
                    BattleStats.guard(target, statGuard, ske.magicDmg, timepoint);
                    FourHeroTalents.directDamage(target, ske.magicDmg, act, timepoint);
                    //检查目标是否有不死
                    if (target.getHp() <= 0)
                    {
                        this.undeadActive(target, timepoint);
                    }

                    //检查施法者是否有吸血buff(不再起作用了)
                    //                var vske = actor.hasVampire();
                    //                if(vske!=null){
                    //                    var vheal = ske.magicDmg * (vske.buffEffVal);
                    //                    var realheal = actor.healHp(vheal);
                    //                    EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal,timepoint,actor,-Math.floor(realheal));
                    //
                    //                    var bmg = BattleManager.shared();
                    //                    if(bmg.replaydata){
                    //                        bmg.replaydata.pushAction(timepoint,BattleEvent.onHeal,[timepoint,actor,-Math.floor(realheal)]);
                    //                    }
                    //                    if(bmg && bmg.openlog){
                    //                        cc.log("["+timepoint+"] >>【" + actor.hero.config.name+ "(id:"+actor.id + ",x:"+
                    //                            actor.getCurPosition().x+",y:"+actor.getCurPosition().y+")】受到了 =="+(realheal)+"== 点治疗");
                    //                    }
                    //                }

                    //检查目标是否有鲛肌（将伤害的百分比转化成法伤）
                    var jjske = target.hasJiaoJi();
                    if (jjske != null)
                    {
                        var md = ske.magicDmg * (jjske.buffEffVal);
                        stat_add(target, "magicDmg", md);
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onDamageUp, timepoint, target, md);


                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onDamageUp, [timepoint, target, md]);
                        }
                    }

                    //检查目标是否有医疗查克拉，有则将伤害转治疗平均分给队友
                    var mhske = target.hasMagicHeal();
                    if (mhske != null)
                    {
                        var alldmg = ske.magicDmg * mhske.buffEffVal;
                        var friends = target.getAliveFriends(bm);
                        BattleAI.shared().removeUnit(friends, target);

                        if (friends.length > 0)
                        {
                            //特殊处理：香磷的技能，当此效果触发时，发动技能20355
                            var linkaction = new BattleAction();
                            linkaction.casterAction = true;
                            linkaction.actor = target;
                            var tgr = friends.slice(0);
                            linkaction.target = tgr[0];
                            tgr.splice(0, 1);
                            if (tgr.length > 0)
                            {
                                linkaction.appendTargets = tgr;
                            }
                            linkaction.skill = target.findSkillByConfigId(20355);
                            linkaction.skill.effects[0].buffStatus = SKILLEFFECT_HEAL;
                            linkaction.skill.effects[0].isactive = true;
                            linkaction.skill.effects[0].startCountPoint = timepoint;
                            linkaction.skill.effects[0].removePoint = 0;
                            linkaction.skill.effects[0].doEffStarted = false;
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onCast, timepoint, target, linkaction);
                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onCast, [timepoint, target, linkaction]);
                            }

                            if (bmg && bmg.openlog)
                            {
                                cc.log("[" + timepoint + "] >> 【" + target.hero.config.name + "(id:" + target.id + ",x:" + target.getCurPosition().x + ",y:" +
                                    target.getCurPosition().y + ")】施放了链接法术 - " + linkaction.skill.config.name);
                            }


                            if (friends.length > 0)
                            {
                                var healnum = Math.floor(alldmg / friends.length);
                                for (var i = 0; i < friends.length; i++)
                                {
                                    if (friends[i] == target)
                                    {
                                        continue;
                                    }
                                    var lacti = linkaction.clone();
                                    lacti.casterAction = false;
                                    lacti.target = friends[i];
                                    lacti.skill.effects[0].heal = healnum;
                                    linkaction.skill.effects[0].startCountPoint = timepoint
                                        + this.getSkillDelayDamtime(target, friends[i], lacti.skill.config);
                                    friends[i].addBattleAction(lacti);
                                }
                            }
                        }

                    }


                    //检查是否有死亡加攻buff
                    if (target.getHp() <= 0)
                    {
                        var agroup = actor.getAliveFriends(bm);
                        for (var i = 0; i < agroup.length; i++)
                        {
                            var ele = agroup[i];
                            if (ele.getHp() <= 0)
                            {
                                continue;
                            }
                            var dmk = ele.hasDMGupWhenKill();
                            if (dmk != null)
                            {
                                ele.physicDmgAppendOnlyABattle += dmk.buffEffVal;
                            }
                        }
                    }
                }
            }
        }

        //血上限
        else if (vareffect == SKILLEFFECT_MAXHP || vareffect == SKILLEFFECT_MAXHP_EX)
        {
            if (effval < 0 && actor !== target && hasKawakiKarma(target))
            {
                ske.isactive = false;
                ske.buffStatus = 0;
                ske.removePoint = timepoint;
                return act;
            }
            ske.buffStatus = vareffect;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
            //如果尚未为buff增加效果则增加（猴子不受此buff影响）
            if (!ske.doEffStarted && target.hero.config.id != 15281)
            {
                if (ske.buffEffVal2 == 0)
                {
                    target.setMaxHp(target.getMaxHp() + effval);
                    target.setHp(target.getHp() + effval);
                } else
                {
                    target.setMaxHp(target.getMaxHp() * (1 + effval));
                    target.setHp(target.getHp() * (1 + effval));
                }
            }
        }

        //法攻
        else if (vareffect == SKILLEFFECT_MAGICDMGUP)
        {
            ske.buffStatus = SKILLEFFECT_MAGICDMGUP;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
            //如果尚未为buff增加效果则增加
            if (!ske.doEffStarted)
            {
                if (ske.buffEffVal2 == 0)
                {
                    stat_add(target, "magicDmg", effval);
                } else
                {
                    stat_add(target, "magicDmg", (1 + effval) * target.magicDmg - target.magicDmg);
                }
            }


            //特殊处理，团臧的技能20471发动后，需要额外发一招 20476
            if (cfg.id == 20471 && effindex == 2)
            {
                var lskill = new Skill(Config.skill[20476]);
                lskill.setLevel(sk.getLevel());
                var linkaction = new BattleAction();
                linkaction.casterAction = false;
                linkaction.actor = actor;
                var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                tobj.t.addBattleAction(linkaction);
                linkaction.target = tobj.t;
                if (tobj.t.id == -1)
                {
                    BattleManager.shared().groundGrounp.push(tobj.t);
                }
                var leffv = 0;
                if (lskill.config.getValByKey("var_1_type") == 0)
                {
                    leffv = (lskill.config.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                } else
                {
                    leffv = (cfg.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                }
                var leffv2 = 0;
                if (lskill.config.getValByKey("var_2_type") == 0)
                {
                    leffv2 = (lskill.config.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                } else
                {
                    leffv2 = (cfg.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                }
                lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                lskill.effects[0].startCountPoint = timepoint;
                lskill.effects[0].removePoint = 0;
                lskill.effects[0].isactive = true;
                lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[0].buffEffVal = leffv;
                lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                lskill.effects[1].startCountPoint = timepoint;
                lskill.effects[1].removePoint = 0;
                lskill.effects[1].isactive = true;
                lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[1].buffEffVal = leffv2;

                linkaction.skill = lskill;
            }
        }

        //眩晕
        else if (vareffect == SKILLEFFECT_STUN || vareffect == SKILLEFFECT_STUN_EXT)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                // var rate = (cfg.getValByKey("var_" + effindex + "_base") + cfg.getValByKey("var_" + effindex + "_inc") * (sk.getLevel() - 1)) * 100;
                // var rdn = target.getRdn(100);
                // if (rdn <= rate)
                // {

                //     ske.buffStatus = SKILLEFFECT_STUN;
                //     ske.breakcast = true;
                //     //打断施法
                //     this.breakCast(bm, target, timepoint, null);
                // }
                // else{
                //     ske.buffStatus = 0;
                //     ske.isactive = false;
                // }


                ske.buffStatus = vareffect;
                ske.breakcast = true;
                //打断施法
                this.breakCast(bm, target, timepoint, null);
            }
        }
        // 免被击退和击飞
        else if(vareffect == SKILLEFFECT_PUSH_IMMUNE){
            ske.buffStatus = vareffect;
        }
        //击退或击飞
        else if (vareffect == SKILLEFFECT_PUSH || vareffect == SKILLEFFECT_KNOCFLY)
        {

            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;
            if (mc == -1 || mc == -2 || target.hasPushImmune()) //防击退
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = cfg.getValByKey("var_" + effindex + "_effect");
                ske.pushDistance += effval;
                var dir = (actor.getCurPosition().x > target.getCurPosition().x) ? -1 : 1;
                var topos = cc.p(target.getCurPosition().x + (dir * effval), target.getCurPosition().y);

                //判断是否会被边缘卡住
                var lside = ((battleMap.width - WINSIZE.width) / 2);
                var rside = (battleMap.width - lside);
                var inscreen = ((target.getCurPosition().x >= lside) && (target.getCurPosition().x <= rside));
                if (inscreen)
                {
                    var toposoutscr = ((topos.x < lside) || (topos.x > rside));
                    if (toposoutscr)
                    {
                        if (topos.x < lside)
                        {
                            topos.x = lside;
                        } else if (topos.x > rside)
                        {
                            topos.x = rside;
                        }
                    }
                }

                //先广播击退或击飞的事件，避免视图同步位置
                var evt = cfg.getValByKey("var_" + effindex + "_effect") == SKILLEFFECT_PUSH ? BattleEvent.onPush : BattleEvent.onPushFly;
                EventDispatcher.shared().dispatchEvent(evt, timepoint, target, topos);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, evt, [timepoint, target, topos]);
                }


                //设置击飞硬直
                target.pushstiffpoint = timepoint + PUSHSTIFFTIME;


                //设置位置
                target.setCurPosition(topos);

                //打断施法
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);


                //清空以此人为目标的单位想法（以防单位跟过去施法）
                if (target)
                    var allunit = bm.attackGroup.concat(bm.defenceGroup);
                for (var i = 0; i < allunit.length; i++)
                {
                    var theunit = allunit[i];
                    if (theunit.idea != null && theunit.idea.target == target)
                    {
                        theunit.removeIdea();
                    }
                }
            }
        }

        //物攻
        else if (vareffect == SKILLEFFECT_PHYSICDMGUP)
        {
            ske.buffStatus = SKILLEFFECT_PHYSICDMGUP;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
            if (effval < 0 && (target.hasImmunity() || target.hasMagicImmunity()))
            {
                imm = true;
            }
            //如果尚未为buff增加效果则增加
            if (!ske.doEffStarted && !imm)
            {
                if (ske.buffEffVal2 == 0)
                {
                    stat_add(target, "physicDmg", effval);
                } else
                {
                    stat_add(target, "physicDmg", (1 + effval) * target.physicDmg - target.physicDmg);
                }
            }

            //特殊处理，凯的技能20401发动后，需要额外发一招 20405
            // 漩涡面麻（10890）技能20895或30895发动后 需要额外发一招20896
            if ((cfg.id == 20401 || cfg.id == 20895 || cfg.id == 30895 ) && effindex == 2)
            {
                var skillId = 0;
                if(cfg.id == 20401)
                {
                    skillId = 20405;
                }
                else if(cfg.id == 20895 || cfg.id == 30895)
                {
                    skillId = 20896;
                }

                var lskill = new Skill(Config.skill[skillId]);
                lskill.setLevel(sk.getLevel());
                var linkaction = new BattleAction();
                linkaction.casterAction = false;
                linkaction.actor = actor;
                var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                tobj.t.addBattleAction(linkaction);
                linkaction.target = tobj.t;
                if (tobj.t.id == -1)
                {
                    BattleManager.shared().groundGrounp.push(tobj.t);
                }
                var leffv = 0;
                if (lskill.config.getValByKey("var_1_type") == 0)
                {
                    leffv = (lskill.config.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                } else
                {
                    leffv = (cfg.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                }
                var leffv2 = 0;
                if (lskill.config.getValByKey("var_2_type") == 0)
                {
                    leffv2 = (lskill.config.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                } else
                {
                    leffv2 = (cfg.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                }
                lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                lskill.effects[0].startCountPoint = timepoint;
                lskill.effects[0].removePoint = 0;
                lskill.effects[0].isactive = true;
                lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[0].buffEffVal = leffv;
                lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                lskill.effects[1].startCountPoint = timepoint;
                lskill.effects[1].removePoint = 0;
                lskill.effects[1].isactive = true;
                lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[1].buffEffVal = leffv2;

                linkaction.skill = lskill;
            }
        }

        //物防
        else if (vareffect == SKILLEFFECT_PHYSICDEFUP)
        {
            ske.buffStatus = SKILLEFFECT_PHYSICDEFUP;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
            if (effval < 0 && (target.hasImmunity() || target.hasMagicImmunity()))
            {
                imm = true;
            }
            //如果尚未为buff增加效果则增加
            if (!ske.doEffStarted && !imm)
            {
                if (ske.buffEffVal2 == 0)
                {
                    stat_add(target, "physicDef", effval);
                } else
                {
                    stat_add(target, "physicDef", (1 + effval) * target.physicDef - target.physicDef);
                }
            }
        }

        //法防
        else if (vareffect == SKILLEFFECT_MAGICDEFUP)
        {
            ske.buffStatus = SKILLEFFECT_MAGICDEFUP;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
            if (effval < 0 && (target.hasImmunity() || target.hasMagicImmunity()))
            {
                imm = true;
            }
            //如果尚未为buff增加效果则增加
            if (!ske.doEffStarted && !imm)
            {
                if (ske.buffEffVal2 == 0)
                {
                    stat_add(target, "magicDef", effval);
                } else
                {
                    stat_add(target, "magicDef", (1 + effval) * target.magicDef - target.magicDef);
                }
            }
        }

        //闪避
        else if (vareffect == SKILLEFFECT_DOGEUP)
        {
            //不会有闪避
        }

        //攻击速度
        else if (vareffect == SKILLEFFECT_ATTACKSPEEDUP)
        {
            ske.buffStatus = SKILLEFFECT_ATTACKSPEEDUP;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");

            if (effval < 0 && (target.hasImmunity() || target.hasMagicImmunity()))
            {
                imm = true;
            }

            //如果尚未为buff增加效果则增加
            if (!ske.doEffStarted && !imm)
            {
                var oldspeed = target.attackSpeed;
                if (cfg.getValByKey("var_" + effindex + "_type") == 0)
                {
                    target.attackSpeed += effval;
                } else
                {
                    target.attackSpeed = LeeTalents.scaleSpeed(target, 1 + ske.buffEffVal);
                }

                //攻击速度改变，需要重新计算冷却时间
                if (target.roundCoolDown > 0)
                {
                    var rc = target.roundCoolDown;
                    var newrc = Math.floor(rc * (oldspeed / target.attackSpeed));
                    target.roundCoolDown = newrc;
                    LeeTalents.clampCooldown(target);
                }
            }
        }

        //物理伤害吸收
        else if (vareffect == SKILLEFFECT_PHYSICDAMAGEABSORB)
        {
            ske.buffStatus = SKILLEFFECT_PHYSICDAMAGEABSORB;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");



            //再不斩（已觉醒）特殊，技能20061发动后，需要额外发一招 20066，等级随同20065
            if (actor.hero.has_awake && cfg.id == 20061 && effindex == 2 && actor == target)
            {
                var lskill = new Skill(Config.skill[20066]);
                lskill.setLevel(actor.hero.getSkillLevelBySkillConfigId(20065));
                var linkaction = new BattleAction();
                linkaction.casterAction = false;
                linkaction.actor = actor;
                var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                tobj.t.addBattleAction(linkaction);
                linkaction.target = tobj.t;
                if (tobj.t.id == -1)
                {
                    BattleManager.shared().groundGrounp.push(tobj.t);
                }
                var leffv = 0;
                if (lskill.config.getValByKey("var_1_type") == 0)
                {
                    leffv = (lskill.config.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                } else
                {
                    leffv = (cfg.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                }
                var leffv2 = 0;
                if (lskill.config.getValByKey("var_2_type") == 0)
                {
                    leffv2 = (lskill.config.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                } else
                {
                    leffv2 = (cfg.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                }
                lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                lskill.effects[0].startCountPoint = timepoint;
                lskill.effects[0].removePoint = 0;
                lskill.effects[0].isactive = true;
                lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[0].buffEffVal = leffv;
                lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                lskill.effects[1].startCountPoint = timepoint;
                lskill.effects[1].removePoint = 0;
                lskill.effects[1].isactive = true;
                lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[1].buffEffVal = leffv2;

                linkaction.skill = lskill;
            }
        }

        //伤害免疫
        else if (vareffect == SKILLEFFECT_DAMAGEIMMUNITY)
        {
            ske.buffStatus = SKILLEFFECT_DAMAGEIMMUNITY;
            ske.buffEffVal = effval;

            //去除不利buff
            target.removeAllDebuff();

            //特殊处理，千人柱间的技能30881发动后，需要额外发一招 30886
            if (cfg.id == 30881 && effindex == 2)
            {
                var lskill = new Skill(Config.skill[20886]);
                lskill.setLevel(sk.getLevel());
                var linkaction = new BattleAction();
                linkaction.casterAction = false;
                linkaction.actor = actor;
                var tobj = BattleAI.shared().getTargets(bm, actor, lskill);
                tobj.t.addBattleAction(linkaction);
                linkaction.target = tobj.t;
                if (tobj.t.id == -1)
                {
                    BattleManager.shared().groundGrounp.push(tobj.t);
                }
                var leffv = 0;
                if (lskill.config.getValByKey("var_1_type") == 0)
                {
                    leffv = (lskill.config.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"));
                } else
                {
                    leffv = (cfg.getValByKey("var_1_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_1_inc"))
                }
                var leffv2 = 0;
                if (lskill.config.getValByKey("var_2_type") == 0)
                {
                    leffv2 = (lskill.config.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                } else
                {
                    leffv2 = (cfg.getValByKey("var_2_base") +
                        (lskill.getLevel() - 1) * lskill.config.getValByKey("var_2_inc"));
                }
                lskill.effects[0].buffStatus = cfg.getValByKey("var_1_effect");
                lskill.effects[0].startCountPoint = timepoint;
                lskill.effects[0].removePoint = 0;
                lskill.effects[0].isactive = true;
                lskill.effects[0].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[0].buffEffVal = leffv;
                lskill.effects[1].buffStatus = cfg.getValByKey("var_2_effect");
                lskill.effects[1].startCountPoint = timepoint;
                lskill.effects[1].removePoint = 0;
                lskill.effects[1].isactive = true;
                lskill.effects[1].doEffStarted = false; //设置false才能进行一次计算
                lskill.effects[1].buffEffVal = leffv2;
                linkaction.skill = lskill;
            }
        }

        //沉默
        else if (vareffect == SKILLEFFECT_SILENT)
        {

            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = SKILLEFFECT_SILENT;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //反伤buff
        else if (vareffect == SKILLEFFECT_FEEDBACK)
        {
            ske.buffStatus = SKILLEFFECT_FEEDBACK;
            ske.buffEffVal = effval;
            //反伤类型 0:固定反伤值  1:反伤百分比
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }


        //混乱
        else if (vareffect == SKILLEFFECT_CHARM)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = SKILLEFFECT_CHARM;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
                target.idea = null;
            }
        }

        //重生
        else if (vareffect == SKILLEFFECT_REVIVE)
        {
            //被动这里不处理
        }

        //召唤
        else if (vareffect == SKILLEFFECT_CALL)
        {
            ske.buffStatus = SKILLEFFECT_CALL;

            var monster = MonsterUnitGenerater.gen(cfg.getValByKey("var_" + effindex + "_base"),
                cfg.getValByKey("var_" + effindex + "_inc"), sk.getLevel(), false);

            // 召唤怪物加本体属性的百分比
            if(cfg.getValByKey("var_1_up") != 0)
            {
                var precent = cfg.getValByKey("var_1_up") + (sk.getLevel() - 1) * cfg.getValByKey("var_2_up")

                monster._maxhp = monster._maxhp + actor._maxhp * precent
                monster.setHp(monster._maxhp)
                monster.physicDmg = monster.physicDmg + actor.physicDmg * precent
                monster.physicDef = monster.physicDef + actor.physicDef * precent
                monster.magicDmg = monster.magicDmg + actor.magicDmg * precent
                monster.magicDef = monster.magicDef + actor.magicDef * precent
            }

            monster.id = actor.id + NEWUNITIDBEGIN + (bm.addedId);
            bm.addedId += 20;
            monster.physicCirt = 0;
            monster.magicCirt = 0;
            monster.calledUnit = true;
            var fg = actor.getFriends(bm);
            fg.push(monster);

            var etar = actor.nearlyEnemy(bm, false, false);
            if (etar == null)
            {
                etar = actor.getEnemies(bm, false, false)[0];
            }

            monster.setCurPosition(cc.p(actor.getCurPosition().x + (
                actor.getCurPosition().x < etar.getCurPosition().x ?
                    60 : -60
            )
                , actor.getCurPosition().y));
            monster.stiffpoint = timepoint + 1000;

            ske.newUnit = monster;


            //白绝添加一个25002的buff
            if (Config.skill[25002] && monster.hero.config.id == 15261)
            {
                var ba = new BattleAction();
                ba.actor = monster;
                ba.target = monster;
                ba.skill = new Skill(Config.skill[25002]);
                ba.skill.setLevel(1);
                ba.skill.effects[0].buffStatus = Config.skill[25002].getValByKey("var_1_effect");
                ba.skill.effects[0].isactive = true;
                ba.skill.effects[0].startCountPoint = timepoint;
                ba.skill.effects[0].removePoint = _timemax_;
                ba.skill.effects[0].doEffStarted = false;
                monster.addBattleAction(ba);
            }

            MuTalents.summoned(actor, monster, sk, timepoint); /* GIAM-TOC */
            if (monster.hero.config.id == 15313 && Config.skill[25015]) {
                // mô tả chỉ ghi giảm tốc nên bỏ phần giảm công (var_1) của bị động này
                var choCfg = Config.skill[25015], choSk = new Skill(choCfg), choMoi = Object.create(choCfg);
                choMoi.getValByKey = function(k) { return k == "var_1_effect" ? 0 : choCfg.getValByKey(k); };
                choSk.config = choMoi;
                choSk.setLevel(1);
                choSk.status = 0;
                monster.addPassiveActionByList([choSk]);
            }
            EventDispatcher.shared().dispatchEvent(BattleEvent.onNewUnitJoin, timepoint, actor, sk, monster);

            var bmg = BattleManager.shared();
            if (bmg.replaydata)
            {
                bmg.replaydata.pushAction(timepoint, BattleEvent.onNewUnitJoin, [timepoint, actor, sk, monster]);
            }
            if (monster._muLinks && MuTalents.plus(actor)) this.countSkillEffect(monster, timepoint, bm);

        }

        //血恢复每阶段
        else if (vareffect == SKILLEFFECT_HEALPERTIME)
        {
            ske.buffStatus = SKILLEFFECT_HEALPERTIME;
            ske.buffEffVal = effval;

            if (cfg.getValByKey("var_" + effindex + "_type") == 0)
            {
                ske.dmgpertime = effval;
            } else
            {
                ske.dmgpertime = effval * actor.magicDmg;//target.getMaxHp();
            }
            ske.dmgpertimelast = efftime;
            ske.dmgpertimetype = 2;

            var perdm = 0;
            perdm = ske.dmgpertime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
            perdm = Math.floor(perdm);
            var spl = efftime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));


            target.hpresume = 0 - perdm; //治疗是负数
            target.hpresumeSplit = spl;
            target.hpresumeLast = timepoint + efftime;
        }

        //能量增长
        else if (vareffect == SKILLEFFECT_POWER)
        {
            ske.buffStatus = SKILLEFFECT_POWER;
            //获取能量
            ske.powerGain += effval;

            //计算能量
            var realadd = target.setPower(target.getPower() + sk.effects[effindex - 1].powerGain);

            if (realadd != 0)
            {
                EventDispatcher.shared().dispatchEvent(BattleEvent.onPowerUp, timepoint, target, realadd);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onPowerUp, [timepoint, target, realadd]);
                }
                if (bmg && bmg.openlog)
                {
                    cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "(id:" + target.id + ",x:" + target.getCurPosition().x + ",y:" +
                        target.getCurPosition().y + ")】获得了 " + sk.effects[effindex - 1].powerGain + " 点能量");
                }
            }
        }

        //治疗
        else if (vareffect == SKILLEFFECT_HEAL)
        {
            ske.buffStatus = SKILLEFFECT_HEAL;

            var healtimes = 3; //治疗的法伤倍数

            //特殊处理：丁次
            if (sk.config.id == 20212)
            {
                healtimes = 1;
            }

            //特殊处理：香磷的治疗倍数为0
            if (sk.config.id == 20355)
            {
                healtimes = 0;
            }

            var amd = actor.magicDmg;
            if (acthasvl)
            {
                if (acthasvl.t == 0)
                {
                    amd += acthasvl.v;
                } else
                {
                    amd *= acthasvl.v;
                }
            }

            if (cfg.getValByKey("var_" + effindex + "_type") == 0)
            {
                ske.heal += (amd * healtimes + effval + actor.magicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
            } else if (cfg.getValByKey("var_" + effindex + "_type") == 1)
            {
                ske.heal += (amd * healtimes * effval + actor.magicDmgAppendOnlyABattle) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
            }

            //计算血量
            var realheal = target.healHp(ske.heal);
            ske.heal = realheal;
        }

        //消失
        else if (vareffect == SKILLEFFECT_DISSAPEAR)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = SKILLEFFECT_DISSAPEAR;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //定身
        else if (vareffect == SKILLEFFECT_STOP)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = SKILLEFFECT_STOP;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //法伤吸收
        else if (vareffect == SKILLEFFECT_MAGICDAMAGEABSORB)
        {
            ske.buffStatus = SKILLEFFECT_MAGICDAMAGEABSORB;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        //点燃
        else if (vareffect == SKILLEFFECT_FIRED)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }

            } else
            {
                ske.buffStatus = SKILLEFFECT_FIRED;
                ske.buffEffVal = effval;
            }
        }

        //变青蛙
        else if (vareffect == SKILLEFFECT_FROG)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = SKILLEFFECT_FROG;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //伤害附加
        else if (vareffect == SKILLEFFECT_DAMAGEAPPEND)
        {
            //被动无需这里处理
            //            ske.buffStatus = SKILLEFFECT_DAMAGEAPPEND;
            //            ske.buffEffVal = effval;
        }

        //牵引
        else if (vareffect == SKILLEFFECT_DRAG)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = cfg.getValByKey("var_" + effindex + "_effect");
                ske.pushDistance += effval;
                ske.breakcast = true;

                var dir = (actor.getCurPosition().x > target.getCurPosition().x) ? 1 : -1;
                var topos = cc.p(target.getCurPosition().x + (dir * effval), target.getCurPosition().y);

                //判断此位置是否超过施法者队伍最近目标的位置，是则以此目标+50的位置为终点(不管是否是魅惑状态均选择敌方)
                var nealytarget = target.nearlyEnemy(bm, false, true);
                if (nealytarget == null)
                {
                    nealytarget = target.getEnemies(bm, false, true)[0];
                }

                if (nealytarget == null) {
                    // 有可能是地板对象，或者是召唤出来的对象
                    if (target.id == -1) {
                        if (target.targetAppend)
                            nealytarget = target.targetAppend[0]
                    }
                }

                if (target.getCurPosition().x > nealytarget.getCurPosition().x)
                {
                    if (topos.x <= nealytarget.getCurPosition().x + DRAGDISTANCE)
                    {
                        topos.x = nealytarget.getCurPosition().x + DRAGDISTANCE;
                    }
                } else
                {
                    if (topos.x >= nealytarget.getCurPosition().x - DRAGDISTANCE)
                    {
                        topos.x = nealytarget.getCurPosition().x - DRAGDISTANCE;
                    }
                }

                //不能牵引超过施法者本身
                if (dir == 1 && topos.x > actor.getCurPosition().x)
                {
                    topos.x = actor.getCurPosition().x - DRAGDISTANCE;
                } else if (dir == -1 && topos.x < actor.getCurPosition().x)
                {
                    topos.x = actor.getCurPosition().x + DRAGDISTANCE;
                }


                //先广播击退或击飞的事件，避免视图同步位置
                EventDispatcher.shared().dispatchEvent(BattleEvent.onDrag, timepoint, target, topos);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onDrag, [timepoint, target, topos]);
                }

                //设置击飞硬直
                target.pushstiffpoint = timepoint + PUSHSTIFFTIME;

                //设置位置
                target.setCurPosition(topos);

                //打断施法
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //共生
        else if (vareffect == SKILLEFFECT_DAMAGECOPY)
        {
            //已在施法时处理
            ske.buffStatus = 0;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        else if (vareffect == SKILLEFFECT_DAMAGETOHEAL)
        {
            //被动技能，无需在这里处理
        }

        //吸血
        else if (vareffect == SKILLEFFECT_VAMPIRE)
        {
            //被动技能，无需这里处理
        }

        //不死
        else if (vareffect == SKILLEFFECT_UNDEAD)
        {
            //被动技能，无需这里处理
        }

        //鲛肌
        else if (vareffect == SKILLEFFECT_JIAOJI)
        {
            //被动技能无需处理
        }

        //水牢
        else if (vareffect == SKILLEFFECT_SHUILAO)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = SKILLEFFECT_SHUILAO;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //医疗查克拉（受到的伤害转移成治疗平均分配给队友）
        else if (vareffect == SKILLEFFECT_MAGICHEAL)
        {
            //被动技能，无需处理
        }

        //查克拉感知（有人发技能则为自身增加查克拉）
        else if (vareffect == SKILLEFFECT_MAGICFEEL)
        {
            //被动技能无需处理
        }

        //伤害吸收盾
        else if (vareffect == SKILLEFFECT_DAMAGESHEILD)
        {
            ske.buffStatus = SKILLEFFECT_DAMAGESHEILD;
            ske.buffEffVal = effval;

            //特殊处理，如果防御力超过9000，则只能吸收5点
            if (target.physicDef >= 9000 && !BonTuongTalents.isPaperShield(cfg.id))
            {
                ske.buffEffVal = 5;
            }
            //特殊处理，如果防御力超过9000，则只能吸收5点
            if (target.magicDef >= 9000 && !BonTuongTalents.isPaperShield(cfg.id))
            {
                ske.buffEffVal = 5;
            }

            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        //查克拉偷取
        else if (vareffect == SKILLEFFECT_MPSTEAL)
        {
            ske.buffStatus = SKILLEFFECT_MPSTEAL;
            ske.buffEffVal = effval;

            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {

                if (target.getPower() < effval)
                {
                    effval = target.getPower();
                }

                if (effval > 0)
                {
                    //扣掉查克拉
                    target.setPower(target.getPower() - effval);

                    //                //增加施法者查克拉
                    //                actor.setPower(actor.getPower()+effval);


                    EventDispatcher.shared().dispatchEvent(BattleEvent.onPowerUp, timepoint, target, -effval);
                    //                EventDispatcher.shared().dispatchEvent(BattleEvent.onPowerUp,timepoint,actor,effval);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onPowerUp, [timepoint, target, -effval]);
                        //                    bmg.replaydata.pushAction(timepoint,BattleEvent.onPowerUp,[timepoint,actor,effval]);
                    }


                    //增加查克拉需要计算弹道
                    actor.willAddPower = (/* KAWAKI-CU-NO */ actor.hero && actor.hero.config.id == 19210 && actor.willAddPowerPoint > 0 ? actor.willAddPower || 0 : 0) + effval;
                    actor.willAddPowerPoint = timepoint + 1300;

                }
            }
        }


        //外道轮回（死亡后为队友回复一定量的血）
        else if (vareffect == SKILLEFFECT_WAIDAOLUNHUI)
        {
            //被动技能无需处理
        }

        //睡眠
        else if (vareffect == SKILLEFFECT_SLEEP)
        {
            if (cfg.id == 40801 && actor.getRdn(100) >= 20 + 4 * FourHeroTalents.level(sk)) {
                ske.isactive = false;
                ske.removePoint = 1;
                return act;
            }
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = SKILLEFFECT_SLEEP;
                ske.buffEffVal = effval;
                ske.breakcast = true;
                this.breakCast(bm, target, timepoint, null);
            }
        }

        //复活敌方
        else if (vareffect == SKILLEFFECT_REVIVEENEMY)
        {
            ske.buffStatus = SKILLEFFECT_REVIVEENEMY;
            ske.buffEffVal = effval;

            var deadtarget = null;
            var fg = target.getFriends(bm);
            for (var fgi = 0; fgi < fg.length; fgi++)
            {
                if (fg[fgi].getHp() <= 0)
                {
                    deadtarget = fg[fgi];
                    break;
                }
            }

            if (deadtarget != null)
            {
                //复活的时候id为原单位加 [NEWUNITIDBEGIN] ,如果复活单位已经是复活过的，则原id复活
                var revivetarget = deadtarget.clone((deadtarget.id > NEWUNITIDBEGIN ? deadtarget.id : deadtarget.id + NEWUNITIDBEGIN + NEWUNITIHTZS));
                revivetarget.physicCirt = 0;
                revivetarget.magicCirt = 0;
                revivetarget.calledUnit = true;
                revivetarget.hero.has_awake = deadtarget.hero.has_awake;

                var sklist = revivetarget.hero.getSkills();
                for (var i = 0; i < sklist.length; i++)
                {
                    if (sklist[i].config && sklist[i].config.id > 20000)
                    {
                        sklist.splice(i, 1);
                        i--;
                    }
                }

                revivetarget.setMaxHp(Math.floor(revivetarget.getMaxHp() * effval));
                revivetarget.setHp(revivetarget.getMaxHp());

                revivetarget.stiffpoint = timepoint + 1000;
                var eg = target.getEnemies(bm, false, true);
                eg.push(revivetarget);

                //将尸体从队伍移除
                BattleAI.shared().removeUnit(fg, deadtarget);

                ske.newUnit = revivetarget;

                //添加一个20115的buff
                if (Config.skill[20115])
                {
                    var ba = new BattleAction();
                    ba.actor = revivetarget;
                    ba.target = revivetarget;
                    ba.skill = new Skill(Config.skill[20115]);
                    ba.skill.setLevel(1);
                    ba.skill.effects[1].buffStatus = Config.skill[20115].getValByKey("var_1_effect");
                    ba.skill.effects[1].isactive = true;
                    ba.skill.effects[1].startCountPoint = timepoint;
                    ba.skill.effects[1].removePoint = 0;
                    ba.skill.effects[1].doEffStarted = false;
                    revivetarget.addBattleAction(ba);
                }



                EventDispatcher.shared().dispatchEvent(BattleEvent.onNewUnitJoin, timepoint, actor, sk, revivetarget);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onNewUnitJoin, [timepoint, actor, sk, revivetarget]);
                }
            }

        }

        //物伤每阶段
        else if (vareffect == SKILLEFFECT_PHYSICDMGPERTIME)
        {
            //检查物免buff
            var pcObj = this.physicBuffCounter(actor, target, bm, timepoint, ske.magicDmg);
            var pc = pcObj.v;

            if (pc < 0)
            {
                ske.buffStatus = 0;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 1);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 1]);
                }
            } else
            {
                ske.buffStatus = SKILLEFFECT_PHYSICDMGPERTIME;
                ske.buffEffVal = effval;

                var apd = LeeTalents.attack(actor);
                // if (acthasvl)
                // {
                //     if (acthasvl.t == 0)
                //     {
                //         apd += acthasvl.v;
                //     } else
                //     {
                //         apd *= acthasvl.v;
                //     }
                // }

                if (cfg.getValByKey("var_" + effindex + "_type") == 0)
                {
                    ske.dmgpertime = Math.max(effval + apd - pc - target.physicDef, 1);
                } else
                {
                    ske.dmgpertime = effval * (apd - pc - target.physicDef); //target.getMaxHp();
                }

                if (acthasvl)
                {
                    if (acthasvl.t == 0)
                    {
                        ske.dmgpertime += acthasvl.v;
                    } else
                    {
                        ske.dmgpertime *= acthasvl.v;
                    }
                }

                ske.dmgpertime = Math.max(ske.dmgpertime, 1);


                ske.dmgpertimelast = efftime;
                ske.dmgpertimetype = 0;

                var perpdmg = 0;
                perpdmg = ske.dmgpertime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                perpdmg = Math.floor(perpdmg);
                perpdmg = Math.max(perpdmg, 1);
                var spl = efftime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));


                target.hpresume = perpdmg;
                target.hpresumeSplit = spl;
                target.hpresumeLast = timepoint + efftime;
                target.hpresumeJump = (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                target.hpresumeIsPhysicDmg = true;
                target.hpresumefromAction = act;
            }
        }

        //法伤每阶段
        else if (vareffect == SKILLEFFECT_MAGICDMGPERTIME)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = SKILLEFFECT_MAGICDMGPERTIME;
                ske.buffEffVal = effval;


                var amd = actor.magicDmg;
                // if (acthasvl)
                // {
                //     if (acthasvl.t == 0)
                //     {
                //         amd += acthasvl.v;
                //     } else
                //     {
                //         amd *= acthasvl.v;
                //     }
                // }

                var permdmg = 0;
                if (cfg.getValByKey("var_" + effindex + "_type") == 0)
                {
                    ske.dmgpertime = Math.max(effval + amd - mc - target.magicDef, 1);
                } else
                {
                    ske.dmgpertime = effval * (amd - mc - target.magicDef); //effval * target.getMaxHp();
                }

                if (acthasvl)
                {
                    if (acthasvl.t == 0)
                    {
                        ske.dmgpertime += acthasvl.v;
                    } else
                    {
                        ske.dmgpertime *= acthasvl.v;
                    }
                }

                ske.dmgpertime = Math.max(ske.dmgpertime, 1);

                ske.dmgpertimelast = efftime;
                ske.dmgpertimetype = 1;


                permdmg = (ske.dmgpertime) / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                permdmg = Math.floor(permdmg);
                permdmg = Math.max(1, permdmg);
                var spl = efftime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));


                target.hpresume = permdmg;
                target.hpresumeSplit = spl;
                target.hpresumeLast = timepoint + efftime;
                target.hpresumeJump = (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                target.hpresumeIsPhysicDmg = false;
                target.hpresumefromAction = act;

                //如果施法者有附加伤害，则需要在每个伤害后面附加该伤害的算数平均值
                var ssske = actor.hasDamageAppend();
                if (ssske)
                {
                    var allappend = ssske.buffEffVal;
                    var perappdm = allappend / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));

                    if (target.hero.config.id == "16301")
                    {
                        //三尾仅受1点伤害
                        allappend = (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
                    }

                    target.hpresumeByAppend = perappdm;

                    actor.dmgTotal += allappend;
                }
            }
        }


        //能量回复每阶段
        else if (vareffect == SKILLEFFECT_POWERPERTIME)
        {
            ske.buffStatus = SKILLEFFECT_POWERPERTIME;
            ske.buffEffVal = effval;

            if (cfg.getValByKey("var_" + effindex + "_type") == 0)
            {
                ske.dmgpertime = effval;
            } else
            {
                ske.dmgpertime = effval * target.getMaxPower();
            }
            ske.dmgpertimelast = efftime;
            ske.dmgpertimetype = 3;

            var permdmg = 0;
            permdmg = ske.dmgpertime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));
            permdmg = Math.floor(permdmg);
            var spl = efftime / (cfg.getValByKey("dam_times") <= 0 ? 1 : cfg.getValByKey("dam_times"));


            target.mpresume = 0 - permdmg;
            target.mpresumeSplit = spl;
            target.mpresumeLast = timepoint + efftime;
            target.mpresumefromAction = act;
        }

        else if (vareffect == SKILLEFFECT_DMGUPWHENKILL)
        {
            //被动技能无需处理
        }



        //斩杀
        else if (vareffect == SKILLEFFECT_KILL)
        {
            ske.buffStatus = SKILLEFFECT_KILL;
            ske.buffEffVal = effval;

            var per = target.getHp() / target.getMaxHp();

            if (target.hero.config.type == Hero.TROOP_TAIL)
            {
                effval = effval / 2;
            }

            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (per <= effval && mc != -2)
            {
                if (OrochimaruTalents.execute(target, timepoint)) {
                    ske.isactive = false;
                    ske.removePoint = 1;
                    return act;
                }
                var hpBeforeExecution = target.getHp();
                target.setHp(hpBeforeExecution - FourHeroTalents.protectHp(target, hpBeforeExecution, timepoint, true, act));
                BattleStats.lost(target, hpBeforeExecution - target.getHp());
                if (target.getHp() > 0) { ske.isactive = false; ske.removePoint = 1; return act; }
                var dmg = 99999;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, target, Math.floor(dmg));

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, target, Math.floor(dmg)]);
                }

                if (bmg && bmg.openlog)
                {
                    cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "(id:" + target.id + ",x:" + target.getCurPosition().x + ",y:" + target.getCurPosition().y + ")】受到了 ==" + Math.abs(dmg) + "== 点伤害(被斩杀）");
                }


                //如果角色有不死buff则去掉不死buff
                var theske = target.hasRevie();
                if (theske && theske.buffStatus == SKILLEFFECT_REVIVE)
                {
                    theske.buffStatus = 0;
                    theske.removePoint = timepoint;
                }
            }
        }



        //解印
        else if (vareffect == SKILLEFFECT_JIEYIN)
        {
            //被动技能无需处理
        }


        //打掉查克拉
        else if (vareffect == SKILLEFFECT_POWERKILL)
        {
            //被动无需处理
        }


        //治疗效果
        else if (vareffect == SKILLEFFECT_HEALEFFECT)
        {
            ske.buffStatus = SKILLEFFECT_HEALEFFECT;
            ske.buffEffVal = effval;
            //效果类型 0:固定反伤值  1:反伤百分比
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        //能量收集限制
        else if (vareffect == SKILLEFFECT_POWERLIMIT)
        {
            ske.buffStatus = SKILLEFFECT_POWERLIMIT;
            if (cfg.id == 40383) ske._painEnergySeal = true;
            ske.buffEffVal = effval;
            //效果类型 0:固定反伤值  1:反伤百分比
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        //buff抑制
        else if (vareffect == SKILLEFFECT_BUFFLIMIT)
        {
            //buff效果限制
            ske.buffStatus = SKILLEFFECT_BUFFLIMIT;
            ske.buffEffVal = effval;

            if (target.hasMagicImmunity() || target.hasImmunity())
            {
                ske.buffStatus = 0;
                ske.buffEffVal = 0;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                //最大血量
                var maxhpobj = target.hasBuff(SKILLEFFECT_MAXHP);
                if (maxhpobj && maxhpobj.ske.buffEffVal > 0)
                {
                    var ohp = target.getHp();
                    this.resumeBuff(target, maxhpobj.ske, timepoint, maxhpobj.sk);
                    var nhp = target.getHp();
                    maxhpobj.ske.isactive = false;
                    maxhpobj.ske.limited = true;
                    maxhpobj.ske.maxhpresume = (ohp - nhp);
                }

                //物攻
                var phatk = target.hasBuff(SKILLEFFECT_PHYSICDMGUP);
                if (phatk && phatk.ske.buffEffVal > 0)
                {
                    var ov = target.physicDmg;
                    this.resumeBuff(target, phatk.ske, timepoint, phatk.sk);
                    var nv = target.physicDmg;
                    phatk.ske.isactive = false;
                    phatk.ske.limited = true;
                    phatk.ske.pdmgresume = (ov - nv);
                }

                //物防
                var phdef = target.hasBuff(SKILLEFFECT_PHYSICDEFUP);
                if (phdef && phdef.ske.buffEffVal > 0)
                {
                    var ov = target.physicDef;
                    this.resumeBuff(target, phdef.ske, timepoint, phdef.sk);
                    var nv = target.physicDef;
                    phdef.ske.isactive = false;
                    phdef.ske.limited = true;
                    phdef.ske.pdefresume = (ov - nv);
                }

                //法攻
                var mgdmg = target.hasBuff(SKILLEFFECT_MAGICDMGUP);
                if (mgdmg && mgdmg.ske.buffEffVal > 0)
                {
                    var ov = target.magicDmg;
                    this.resumeBuff(target, mgdmg.ske, timepoint, mgdmg.sk);
                    var nv = target.magicDmg;
                    mgdmg.ske.isactive = false;
                    mgdmg.ske.limited = true;
                    mgdmg.ske.mdmgresume = (ov - nv);
                }

                //法防
                var mgdef = target.hasBuff(SKILLEFFECT_MAGICDEFUP);
                if (mgdef && mgdef.ske.buffEffVal > 0)
                {
                    var ov = target.magicDef;
                    this.resumeBuff(target, mgdef.ske, timepoint, mgdef.sk);
                    var nv = target.magicDef;
                    mgdef.ske.isactive = false;
                    mgdef.ske.limited = true;
                    mgdef.ske.mdefresume = (ov - nv);
                }

                //攻击速度
                var atkspd = target.hasBuff(SKILLEFFECT_ATTACKSPEEDUP);
                if (atkspd && atkspd.ske.buffEffVal > 0)
                {
                    var ov = target.attackSpeed;
                    this.resumeBuff(target, atkspd.ske, timepoint, atkspd.sk);
                    var nv = target.attackSpeed;
                    atkspd.ske.isactive = false;
                    atkspd.ske.limited = true;
                    atkspd.ske.atkspresume = (ov - nv);
                }


                var thebuff = null;

                //物伤吸收
                thebuff = target.hasBuff(SKILLEFFECT_PHYSICDAMAGEABSORB);
                if (thebuff && thebuff.ske.buffEffVal > 0)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }

                //法伤吸收
                thebuff = null;
                thebuff = target.hasBuff(SKILLEFFECT_MAGICDAMAGEABSORB);
                if (thebuff && thebuff.ske.buffEffVal > 0)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }

                //盾
                thebuff = null;
                thebuff = target.hasBuff(SKILLEFFECT_DAMAGESHEILD);
                if (thebuff)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }


                //复活敌方
                thebuff = null;
                thebuff = target.hasBuff(SKILLEFFECT_REVIVEENEMY);
                if (thebuff)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }

                //能量限制
                thebuff = null;
                thebuff = target.hasBuff(SKILLEFFECT_POWERLIMIT);
                if (thebuff)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }


                //能量限制
                thebuff = null;
                thebuff = target.hasBuff(SKILLEFFECT_HEALEFFECT);
                if (thebuff)
                {
                    thebuff.ske.isactive = false;
                    thebuff.ske.limited = true;
                }
            }
        }


        //数值抑制
        else if (vareffect == SKILLEFFECT_VALUELIMIT)
        {
            ske.buffStatus = SKILLEFFECT_VALUELIMIT;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }

        //伤害收集
        else if (vareffect == SKILLEFFECT_DMGCOLLECTER)
        {
            ske.buffStatus = SKILLEFFECT_DMGCOLLECTER;
            ske.buffEffVal = effval;
            ske.buffEffVal2 = cfg.getValByKey("var_" + effindex + "_type");
        }


        //抱拉（把目标拉到自己身后）
        else if (vareffect == SKILLEFFECT_HUGDRAG)
        {
            //检查魔免buff
            var mc = (this.magicBuffCounter(actor, target, bm, timepoint, ske.magicDmg)).v;

            if (mc == -1 || mc == -2)
            {
                ske.buffStatus = 0;
                ske.isactive = false;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 2);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 2]);
                }
            } else
            {
                ske.buffStatus = cfg.getValByKey("var_" + effindex + "_effect");
                ske.breakcast = true;

                var dir = (actor.getCurPosition().x > target.getCurPosition().x) ? 1 : -1;
                var topos = cc.p(actor.getCurPosition().x + (dir * 90), actor.getCurPosition().y);


                //设置击飞硬直
                target.pushstiffpoint = timepoint + PUSHSTIFFTIME / 4;

                //设置位置
                target.setCurPosition(topos);

                //打断施法
                this.breakCast(bm, target, timepoint, null);
            }
        }


        else if (vareffect == SKILLEFFECT_SHANBI)
        {
            //被动技能无需处理
        }

        else if (vareffect == SKILLEFFECT_PHYSICCRIT)
        {
            //被动技能无需处理
        }

        else if (vareffect == SKILLEFFECT_MAGICCRIT)
        {
            //被动技能无需处理
        }

        //致死打击
        else if (vareffect == SKILLEFFECT_LETHAL)
        {
            //如果已有致死buff，则刷新旧buff并且叠加一层
            ske.buffStatus = SKILLEFFECT_LETHAL;
            //ske.buffEffVal2 = 1;
            //var hasbuff = target.hasLethal(sk);
            //if(hasbuff != null){
            //    hasbuff.ske.buffEffVal2 += 1;
            //    hasbuff.ske.removePoint = 0;
            //    this.setSkillEndTime(hasbuff.sk,efftime,effindex,target,timepoint);
            //
            //    //该效果不再计算
            //    ske.buffEffVal2 = 0;
            //    ske.doEffStarted = true;
            //    ske.removePoint = 1;
            //    ske.isactive = false;
            //}
        }
        // 主动解印
        else if(vareffect == SKILLEFFECT_ACTIVE){
            if(target.id == actor.id){
                target.removeAllDebuff()
            }
            else{

                //解印几率
                var rate = (cfg.getValByKey("var_1_base") + (sk.getLevel() - 1) * cfg.getValByKey("var_1_inc")) * 100;
                var rdn = target.getRdn(100);
                if(rdn < rate){
                    target.removeAllDebuff()
                }

            }

        }
        // 破除无敌
        else if(vareffect == SKILLEFFECT_BREAK_IMMUNITY){
            if(target.hasDamageImmunity()){
                target.removeDamageImmunityBuff();
            }
        }




        //计算该技能持续时间并设置进技能影响
        if (!ske.doEffStarted && !imm)
        {
            this.setSkillEndTime(sk, efftime, effindex, target, timepoint);
        }

        HakuTalentMechanics.resolved(this, act, effindex, timepoint, bm);
        if (effindex == 1) HiruzenTalents.burn(act, ske, timepoint);
        if (meiOldHp > 0) MeiTalents.afterHit(act, ske, vareffect, meiOldHp, timepoint, bm);
        if (!act._clayBlast) OrochimaruTalents.afterHit(act, ske, vareffect, timepoint, bm);
        if (clayOldHp > 0) DeidaraTalents.afterHit(act, ske, clayOldHp, timepoint, bm);
        LeeTalents.finishHit(act, timepoint);
        LeeTalents.update(target, timepoint);
        FourHeroTalents.afterHit(this, act, ske, effindex, timepoint);
        BonTuongTalents.afterHit(act, ske, effindex, timepoint, bm);

        //检查是否被击杀，如果是则为施法者增加能量30点
        if (target.id > 0 && target.getHp() <= 0 && !target.powerSended)
        {
            var add = target.hero.config.dead_power || 30
            var realadd = actor.setPower(actor.getPower() + add);

            target.powerSended = true;

            // 检查目标是否有重生，有则复活并将buff设置为消失，持续1秒
            var hasrevie = target.hasRevie();
            if (hasrevie != null)
            {
                // 广播一条假死信息
                EventDispatcher.shared().dispatchEvent(BattleEvent.onPretendDead, timepoint, target);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onPretendDead, [timepoint, target]);
                }

                if (bmg && bmg.openlog)
                {
                    cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "】已假死");
                }

                var durTime = (hasrevie.skillid == 20326) ? 3000 : 1000
                var dmgmaked = target.dmgTotal;
                hasrevie.startCountPoint = 0;
                target.reset(true);
                target.dmgTotal = dmgmaked;
                target.stiffpoint += timepoint + durTime;

                if (hasrevie.buffEffVal2 == 0)
                {
                    target.setHp(hasrevie.buffEffVal);
                } else
                {
                    target.setHp(hasrevie.buffEffVal * target.getMaxHp());
                }
                hasrevie.revive = true;
                BonTuongTalents.revived(target, timepoint + durTime);

                // 重生后直接改变buff为消失buff，持续一秒
                hasrevie.startCountPoint = 0;
                hasrevie.removePoint = timepoint + durTime;
                hasrevie.isactive = true;
                hasrevie.doEffStarted = true;
                hasrevie.buffStatus = SKILLEFFECT_DISSAPEAR;

                var ba = new BattleAction();
                ba.actor = target;
                ba.target = target;
                ba.skill = new Skill(Config.skill[hasrevie.skillid]);
                ba.skill.effects[0] = hasrevie;
                target.addBattleAction(ba);
            }

            // 打断该施法者的施法
            this.breakCast(bm, target, timepoint, null);

            // 飞段觉醒 复活造成伤害
            if(hasrevie != null &&
                hasrevie.skillid == 20326)
            {
                var cfg = Config.skill[20327];
                var eg = target.getAliveEnemy(BattleManager.shared().battleModle, false, true);
                var egall = eg.slice(0);
                var castaction = new BattleAction();
                castaction.casterAction = true;
                castaction.actor = target;
                if (eg == null || eg.length == 0)
                {
                    eg = target.getEnemies(bm, false, true);
                }
                castaction.target = eg[0];
                eg.splice(0, 1);
                castaction.appendTargets = eg;
                castaction.skill = new Skill(cfg);

                EventDispatcher.shared().dispatchEvent(BattleEvent.onCast, timepoint, target, castaction);
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onCast, [timepoint, target, castaction]);
                }

                // 添加第四个技能
                var list = []
                list.push(target.hero.getSkillBySkillConfigId(20324))
                list.push(target.hero.getSkillBySkillConfigId(20323))
                target.addTacticValue()
                target.addPassiveActionByList(list)

                var ba = new BattleAction();
                ba.actor = target;
                ba.skill = new Skill(cfg);
                ba.skill.setLevel(target.findSkillByConfigId(20326).getLevel());
                ba.appendTargets = null;
                ba.casterAction = false;
                // 生成一个或多个SkillEffect用于计算buff产生的效果
                var sk = ba.skill;
                for (var k = 1; k <= 3; k++)
                {
                    var cfg = sk.config;
                    if (cfg.getValByKey("var_" + k + "_effect") > 0)
                    {
                        var effval = 0;
                        if (cfg.getValByKey("var_" + k + "_type") == 0)
                        {
                            effval = (cfg.getValByKey("var_" + k + "_base") + (sk.getLevel() - 1) * cfg.getValByKey("var_" + k + "_inc"));
                        } else
                        {
                            effval = (cfg.getValByKey("var_" + k + "_base") + (sk.getLevel() - 1) * cfg.getValByKey("var_" + k + "_inc"));
                        }

                        var efftime = 0;
                        efftime = (cfg.getValByKey("time") + (sk.getLevel() - 1) * cfg.getValByKey("time_inc"));

                        var ske = BattleSkillEffect.newOneUnit();
                        ske.buffStatus = cfg.getValByKey("var_" + k + "_effect");
                        var dt = sk.config.getValByKey("dam_time");
                        if (dt > 10000 && dt < 20000)
                        {
                            dt -= 10000;
                        }
                        if (dt > 20000)
                        {
                            dt -= 20000;
                        }
                        ske.startCountPoint = timepoint + dt;
                        ske.removePoint = 0;
                        ske.isactive = true;
                        ske.doEffStarted = false; //设置false才能进行一次计算
                        ske.buffEffVal = effval;
                        sk.effects[k - 1] = ske;
                    }
                }

                for (var kk = 0; kk < egall.length; kk++)
                {
                    if (ba.target == null)
                    {
                        ba.target = egall[kk];
                    }
                    var baclone = ba.clone();
                    baclone.target = egall[kk];
                    egall[kk].addBattleAction(baclone);
                }
            }

            if (realadd > 0)
            {
                EventDispatcher.shared().dispatchEvent(BattleEvent.onPowerUp, timepoint, actor, add);
                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onPowerUp, [timepoint, actor, add]);
                }

                if (bmg && bmg.openlog)
                {
                    cc.log("[" + timepoint + "] >>【" + actor.hero.config.name + "(id:" + actor.id + ",x:" + actor.getCurPosition().x + ",y:" +
                        actor.getCurPosition().y + ")】获得了 30(击杀" + target.hero.config.name + "id:" + target.id + "奖励) 点能量");
                }
            }
        }

        //累计总伤害
        if (ske.physicDmg > 0)
        {
            actor.dmgTotal += ske.physicDmg;
        }
        if (ske.magicDmg > 0)
        {
            actor.dmgTotal += ske.magicDmg;
        }

        ske.doEffStarted = true;

        //如果目标免疫，则直接设置action过期
        if (imm)
        {
            ske.doEffStarted = false;
            ske.isactive = false;
            ske.removePoint = 1;
        }

        //增加被打击者能量,仅第一层effect,及不益action产生能量
        if (effindex == 1 && !act.isCopyAction && cfg.getValByKey("type") != SKILLTYPE_PASSIVE && ske.immunityType == 0
            && (
                vareffect == SKILLEFFECT_PHYSICDAMAGE ||
                vareffect == SKILLEFFECT_MAGICDAMAGE ||
                vareffect == SKILLEFFECT_FIREDAMAGE ||
                vareffect == SKILLEFFECT_PHYSICDMGPERTIME ||
                vareffect == SKILLEFFECT_MAGICDMGPERTIME
            )
        )
        {
            //        target.setPower(target.getPower()+5);
            target.setPower(target.getPower() + 4);
        }

        return act;
    },

    /**
     * 计算技能的持续时间
     * @param sk
     * @param last
     * @param effindex
     * @param unit
     * @param timepoint
     */
    setSkillEndTime: function(sk, last, effindex, unit, timepoint) {
        var skcef = sk.config.getValByKey("var_" + effindex + "_effect");

        if ((last == 0 && sk.effects[effindex - 1].removePoint == 0) || (
            skcef == SKILLEFFECT_PHYSICDAMAGE ||
            skcef == SKILLEFFECT_MAGICDAMAGE ||
            skcef == SKILLEFFECT_HEAL ||
            skcef == SKILLEFFECT_FIREDAMAGE ||
            skcef == SKILLEFFECT_POWER ||
            skcef == SKILLEFFECT_MPSTEAL ||
            skcef == SKILLEFFECT_SHUANGSHIQUAN ||
            skcef == SKILLEFFECT_DRAG ||
            skcef == SKILLEFFECT_PUSH ||
            skcef == SKILLEFFECT_KNOCFLY
        ))
        {
            //非持续技能，结束时间等于开始时间
            sk.effects[effindex - 1].removePoint = sk.effects[effindex - 1].startCountPoint;
        } else if (sk.effects[effindex - 1].removePoint == 0)
        {
            //持续技能，结束时间等于开始加维持时间
            var hmi = false;
            if (sk.config.getValByKey("arng") != SKILLARNG_SELF)
            {
                hmi = unit.hasMagicImmunity();
            }

            //无敌类型的技能无视魔免
            if (sk.config.getValByKey("var_1_effect") == SKILLEFFECT_DAMAGEIMMUNITY
                || sk.config.getValByKey("var_2_effect") == SKILLEFFECT_DAMAGEIMMUNITY
                || sk.config.getValByKey("var_3_effect") == SKILLEFFECT_DAMAGEIMMUNITY
            )
            {
                hmi = false;
            }

            if (hmi && hmi != sk.effects[effindex - 1])
            {
                //检查目标是否有魔免，有则不上此buff
                sk.effects[effindex - 1].removePoint = 1;
                sk.effects[effindex - 1].isactive = false;
            } else
            {
                sk.effects[effindex - 1].removePoint = sk.effects[effindex - 1].startCountPoint + last;
                //广播buff开始
                if (effindex > 1 && sk.effects[effindex - 1].isactive && sk.effects[effindex - 1].immunityType == 0)
                {
                    //第一个效果不会是buff
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onBuffStart, timepoint, unit, sk);

                    var bmg = BattleManager.shared();
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onBuffStart, [timepoint, unit, sk]);
                    }
                    if (bmg && bmg.openlog)
                    {
                        cc.log("[" + timepoint + "] >>【" + unit.hero.config.name + "(id:" + unit.id + ",x:" + unit.getCurPosition().x + ",y:" + unit.getCurPosition().y + ")】受到了技能 ==" + sk.config.name + "== 的BUFF影响");
                    }
                }
            }

        }
    },

    /**
     * 计算从发招到目标中招的间隔时间
     * @param actor
     * @param target
     * @param configskill
     * @returns {*}
     */
    getSkillDelayDamtime: function(actor, target, configskill) {
        if (HiruzenTalents.shot(configskill.id)) return HiruzenTalents.flight(actor, target, Config.skillEffect[configskill.id]);
        if (configskill.id == 47603) return 1500;
        /*
         *  延时说明  <10000 表示延时时间
         *           >10000 <20000 轨迹技能，表示准备时间
         *           >20000 无法被打断的技能，表示延时时间
         * */


        var rtn = configskill.getValByKey("dam_time");
        var cfgske = Config.skillEffect[configskill.id];

        var ls = LOCUSSPEED;
        if (cfgske)
        {
            ls = cfgske.fly_speed;
        }

        if (configskill.getValByKey("dam_time") >= 10000 && configskill.getValByKey("dam_time") < 20000)
        {
            //轨迹技能，需要计算轨迹飞行时间
            var distance = Math.abs(actor.getCurPosition().x - target.getCurPosition().x);
            var locustime = distance / ls * 1000;
            rtn = configskill.getValByKey("dam_time") + locustime - 10000;
        }
        if (configskill.getValByKey("dam_time") > 20000)
        {
            //无法打断的技能
            rtn = configskill.getValByKey("dam_time") - 20000;
        }
        return rtn;
    },

    /**
     * 打断施法者的施法
     * @param bm
     * @param caster
     * @param timepoint
     * @param act
     */
    breakCast: function(bm, caster, timepoint, act) {
        var rtn = null;
        var alltarget = bm.attackGroup.concat(bm.defenceGroup);
        var bmg = BattleManager.shared();
        if (bmg.groundGrounp && bmg.groundGrounp.length > 0)
        {
            alltarget = alltarget.concat(bmg.groundGrounp);
        }

        if (act != null)
        {
            //当被打断单位正在蓄力时，不播放受击动作（由伤害带来的打断）
            if (caster.skillcatagroy == SKILLCATAGORY_LAST)
            {
                act.breakcast = false;
            } else
            {
                act.breakcast = true;
            }
        } else
        {
            //如果是buff带来的打断，需要清除动作
            if (caster.inSkillPowerStatus)
            {
                caster.resetSkillGrow();
            }
            if (caster.inSkillGuildStatus)
            {
                caster.resetSkillGuild();
            }
        }

        //蓄力状态受击（非buff影响 act!=null），直接发招且进入受击硬直，非蓄力状态打断施法者想法
        if (caster.inSkillPowerStatus && act != null)
        {
            caster.skillcatagroyMaxTo = timepoint;
        } else
        {
            caster.removeIdea();
        }


        if (caster.movingToTarget)
        {
            caster.stopMove();
        }

        //遍历所有单位，查找单位身上该施法者的技能效果，如果尚未产生则打断产生
        for (var i = 0; i < alltarget.length; i++)
        {
            var target = alltarget[i];


            // -2 是因为需要判断是否有持续效果的技能 -1:hpresumefromAction, -2mpresumefromAction
            for (var j = -2; j < target.actions.length; j++)
            {

                var action = null;
                if (j >= 0 && j < target.actions.length)
                {
                    action = target.actions[j];
                } else if (j == -1)
                {
                    action = target.hpresumefromAction;
                } else if (j == - 2)
                {
                    action = target.mpresumefromAction;
                }

                if (action == null)
                {
                    continue;
                }

                //如果该动作是由施法者产生
                if (action.actor == caster)
                {
                    var skill = action.skill;
                    //该类型技能无法打断 20000+延时时间
                    if (skill.config.getValByKey("dam_time") >= 20000)
                    {
                        continue;
                    }

                    //特殊：香磷的恢复技能无法打断
                    if (skill.config.id == 20355)
                    {
                        continue;
                    }

                    //特殊：飞段复活技能无法打断
                    if (skill.config.id == 20326)
                    {
                        continue;
                    }

                    var rmthisact = false;
                    for (var k = 0; k < skill.effects.length; k++)
                    {
                        var effect = skill.effects[k];
                        //如果尚未产生效果才打断
                        if (effect.startCountPoint && !effect.doEffStarted)
                        {
                            //
                            var timelessed = effect.startCountPoint - timepoint;

                            //如果尚未激活的话，需要判断是否是轨迹技能，是则需要判断飞行道具是否已飞出
                            if (skill.config.getValByKey("dam_time") > 10000 && skill.config.getValByKey("dam_time") < 20000)
                            {
                                //飞行道具,判断道具是否已飞出
                                //计算飞行道具的飞行时间
                                var distance = Math.abs(caster.getCurPosition().x - target.getCurPosition().x);

                                var ls = LOCUSSPEED;

                                var cfgske = Config.skillEffect[skill.config.id];
                                if (cfgske)
                                {
                                    ls = cfgske.fly_speed;
                                }

                                var flyingtime = distance / ls * 1000;

                                //如果当前时间点 比 影响时间点去掉飞行时间的点（开始飞行时间点）靠前，说明尚未飞行，则打断
                                if (timepoint < (effect.startCountPoint - flyingtime))
                                {
                                    if (j > 0 && j < target.actions.length && j >= 0)
                                    {
                                        rmthisact = true;
                                    } else if (j == -1)
                                    {
                                        target.hpresume = 0;
                                        target.hpresumeLast = 0;
                                        target.hpresumeSplit = 0;
                                        target.hpresumeCD = 0;
                                        target.hpresumefromAction = null;
                                    } else if (j == -2)
                                    {
                                        target.mpresume = 0;
                                        target.mpresumeLast = 0;
                                        target.mpresumefromAction = null;
                                        target.mpresumeSplit = 0;
                                        target.mpresumeCD = 0;
                                    }
                                    EventDispatcher.shared().dispatchEvent(BattleEvent.onBreakCast, timepoint, caster);

                                    if (bmg.replaydata)
                                    {
                                        bmg.replaydata.pushAction(timepoint, BattleEvent.onBreakCast, [timepoint, caster]);
                                    }
                                    rtn = skill;
                                }
                            } else
                            {
                                //非飞行道具，打断
                                if (j >= 0)
                                {
                                    rmthisact = true;
                                } else if (j == -1)
                                {
                                    target.hpresume = 0;
                                    target.hpresumeLast = 0;
                                    target.hpresumeSplit = 0;
                                    target.hpresumeCD = 0;
                                    target.hpresumefromAction = null;
                                } else if (j == -2)
                                {
                                    target.mpresume = 0;
                                    target.mpresumeLast = 0;
                                    target.mpresumefromAction = null;
                                    target.mpresumeSplit = 0;
                                    target.mpresumeCD = 0;
                                }
                                EventDispatcher.shared().dispatchEvent(BattleEvent.onBreakCast, timepoint, caster);

                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onBreakCast, [timepoint, caster]);
                                }

                                rtn = skill;
                                if (action.isCopyAction || action.isCloneAction)
                                {
                                    rtn = null;
                                }
                            }
                        } else
                        {
                            //如果已产生效果，则需要判断技能是否是读条技能，是则打断
                            if (skill.config.getValByKey("category") == SKILLCATAGORY_GUIDE)
                            {
                                EventDispatcher.shared().dispatchEvent(BattleEvent.onBuffEnd, timepoint, target, skill);

                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onBuffEnd, [timepoint, target, skill]);
                                }

                                if (j < target.actions.length && j >= 0)
                                {
                                    rmthisact = true;
                                } else if (j == -1)
                                {
                                    target.hpresume = 0;
                                    target.hpresumeLast = 0;
                                    target.hpresumeSplit = 0;
                                    target.hpresumeCD = 0;
                                    target.hpresumefromAction = null;
                                } else if (j == -2)
                                {
                                    target.mpresume = 0;
                                    target.mpresumeLast = 0;
                                    target.mpresumefromAction = null;
                                    target.mpresumeSplit = 0;
                                    target.mpresumeCD = 0;
                                }

                                EventDispatcher.shared().dispatchEvent(BattleEvent.onBreakCast, timepoint, caster);

                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onBreakCast, [timepoint, caster]);
                                }

                                EventDispatcher.shared().dispatchEvent(BattleEvent.onSkillGuildEnd, timepoint, caster, action);

                                if (bmg.replaydata)
                                {
                                    bmg.replaydata.pushAction(timepoint, BattleEvent.onSkillGuildEnd, [timepoint, caster, action]);
                                }

                                caster.inSkillGuildStatus = false;
                                caster.skillguildTo = 0;
                            }

                        }
                    }

                    if (rmthisact)
                    {
                        target.actions.splice(j, 1);
                        j--;
                        if (bmg && bmg.openlog)
                        {
                            cc.log("[" + timepoint + "]" + caster.hero.config.name + "的技能[" + skill.config.name + "]被打断了");
                        }
                    }
                }
            }
        }

        return rtn;
    },

    /**
     * 检查是否有物理相关的buff
     * @param actor
     * @param target
     * @param bm
     * @param timepoint
     * @param damage
     * @return -1 物理免疫 0无相关buff  >0 物理免伤或防御增长
     */
    physicBuffCounter: function(actor, target, bm, timepoint, damage) {
        var rtn = 0;
        var needsp = true;
        if (target.actions.length == 0)
        {
            return 0;
        }
        var iswudi = false;
        var isimmunity = false;
        var allxishou = false;

        var changeEff = [];     //需要变更数值的buff,在确定没有无敌的情况下最终一起计算
        var changeEffVal = [];
        var statShare = [];

        var hasBufflimit = target.hasBuffLimit();

        for (var i = 0; i < target.actions.length; i++)
        {
            var ac = target.actions[i];
            var sk = ac.skill;
            for (var j = 0; j < sk.effects.length; j++)
            {
                var ske = sk.effects[j];

                if (!ske.isactive)
                {
                    continue;
                }

                if (ske.buffStatus == SKILLEFFECT_DAMAGEIMMUNITY || ske.buffStatus == SKILLEFFECT_DISSAPEAR)
                {
                    iswudi = true;
                    ske.immunityType = 3;
                    isimmunity = true;
                    break;
                }


                if (ske.buffStatus == SKILLEFFECT_PHYSICDAMAGEABSORB && ske.buffEffVal2 == 1 && ske.buffEffVal == 1)
                {
                    if ((actor !== target && hasKawakiKarma(actor))) {
                        rtn += 0.37 * damage;
                        statShare.push([ac.actor, 0.37 * damage, 1]);
                        needsp = false;
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 5);
                        if (BattleManager.shared().replaydata)
                            BattleManager.shared().replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 5]);
                        continue;
                    }
                    isimmunity = true;
                    ske.immunityType = 1;
                    break;
                }

                //没有物理免疫的情况下计算其他buff
                if (!isimmunity && !hasBufflimit)
                {
                    //物防buff 或 物免伤buff
                    if (ske.buffStatus == SKILLEFFECT_PHYSICDAMAGEABSORB)
                    {
                        var num;
                        if (ske.buffEffVal2 == 0)
                        {
                            num = ske.buffEffVal;
                            needsp = true;
                        } else
                        {
                            num = ske.buffEffVal * damage;
                            needsp = false;
                        }
                        var dm = sk.config.getValByKey("dam_times");
                        rtn += (num / (dm == 0 ? 1 : dm)) * ((actor !== target && hasKawakiKarma(actor)) ? 0.37 : 1);
                        statShare.push([ac.actor, (num / (dm == 0 ? 1 : dm)) * ((actor !== target && hasKawakiKarma(actor)) ? 0.37 : 1), 1]);

                        if (num > 0)
                        {
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 5);

                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 5]);
                            }
                        }
                    }

                    if (ske.buffStatus == SKILLEFFECT_DAMAGESHEILD)
                    {
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 4);
                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 4]);
                        }

                        //如果是伤害吸收，则需要减掉盾的hp
                        if (damage < ske.buffEffVal)
                        {
                            //如果盾的血大于伤害，则返回全部吸收
                            rtn = damage;
                            statShare = statShare.filter(function(r) { return !r[2]; });
                            statShare.push([ac.actor, damage]);
                            changeEff.push(ske);
                            changeEffVal.push(ske.buffEffVal - damage);
                            allxishou = true;
                            break;
                        } else
                        {
                            //如果盾的血量无法支持全部吸收，则减掉当前盾的免伤
                            rtn += ske.buffEffVal;
                            statShare.push([ac.actor, ske.buffEffVal]);

                            //伤害仅剩下去掉免伤的部分
                            damage -= ske.buffEffVal;

                            changeEff.push(ske);
                            changeEffVal.push(0);
                        }

                    }
                }
            }
        }

        rtn = Math.ceil(rtn);

        if (isimmunity)
        {
            rtn = -1;
            if (iswudi)
            {
                rtn = -2;
            }
        } else
        {
            //如果没有免疫buff，则改变buff状态值
            for (var i = 0; i < changeEff.length; i++)
            {
                changeEff[i].buffEffVal = changeEffVal[i];

                //如果伤害吸收已失效，则删除之
                if (changeEff[i].buffEffVal == 0)
                {
                    changeEff[i].removePoint = timepoint;
                    BonTuongTalents.shieldBroken(actor, target, changeEff[i], timepoint);
                }
            }
            //            if(rtn<0){
            //                //防御已被减成负数
            //                rtn = 0;
            //            }
        }


        if (allxishou)
        {
            target.allxishou = true;
        }

        return { v: rtn, n: needsp, a: statShare };
    },

    /**
     * 检查是否有魔法相关buff
     * @param actor
     * @param target
     * @param bm
     * @param timepoint
     * @param damage
     * @return -1 魔法免疫 0无相关buff  >0 魔法免伤或魔防增长
     */
    magicBuffCounter: function(actor, target, bm, timepoint, damage) {
        if (target.actions.length == 0)
        {
            return 0;
        }

        if (actor == target)
        {
            //对自己发的技能不魔免
            return 0;
        }

        var rtn = 0;
        var needsp = true;
        var iswudi = false;
        var isimmunity = false;
        var allxishou = false;

        var changeEff = [];     //需要变更数值的buff,在确定没有无敌的情况下最终一起计算
        var changeEffVal = [];
        var statShare = [];

        var hasBufflimit = target.hasBuffLimit();

        for (var i = 0; i < target.actions.length; i++)
        {
            var ac = target.actions[i];
            var sk = ac.skill;
            for (var j = 0; j < sk.effects.length; j++)
            {
                var ske = sk.effects[j];

                if (!ske.isactive)
                {
                    continue;
                }

                if (ske.buffStatus == SKILLEFFECT_DAMAGEIMMUNITY || ske.buffStatus == SKILLEFFECT_DISSAPEAR)
                {
                    isimmunity = true;
                    ske.immunityType = 3;
                    iswudi = true;
                    break;
                }

                if (ske.buffStatus == SKILLEFFECT_MAGICDAMAGEABSORB && ske.buffEffVal2 == 1 && ske.buffEffVal == 1)
                {
                    if ((actor !== target && hasKawakiKarma(actor))) {
                        rtn += 0.37 * damage;
                        statShare.push([ac.actor, 0.37 * damage, 1]);
                        needsp = false;
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 5);
                        if (BattleManager.shared().replaydata)
                            BattleManager.shared().replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 5]);
                        continue;
                    }
                    isimmunity = true;
                    ske.immunityType = 2;
                    break;
                }

                //没有伤害免疫的情况下计算其他buff
                if (!isimmunity && !hasBufflimit)
                {
                    //法防buff 或 法免伤buff
                    if (ske.buffStatus == SKILLEFFECT_MAGICDAMAGEABSORB)
                    {
                        var num;
                        if (ske.buffEffVal2 == 0)
                        {
                            num = ske.buffEffVal;
                            needsp = true;
                        } else
                        {
                            num = ske.buffEffVal * damage;
                            needsp = false;
                        }

                        var dm = sk.config.getValByKey("dam_times");
                        rtn += (num / (dm == 0 ? 1 : dm)) * ((actor !== target && hasKawakiKarma(actor)) ? 0.37 : 1);
                        statShare.push([ac.actor, (num / (dm == 0 ? 1 : dm)) * ((actor !== target && hasKawakiKarma(actor)) ? 0.37 : 1), 1]);

                        if (rtn > 0)
                        {
                            EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 5);
                            var bmg = BattleManager.shared();
                            if (bmg.replaydata)
                            {
                                bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 5]);
                            }
                        }
                    }

                    if (ske.buffStatus == SKILLEFFECT_DAMAGESHEILD)
                    {
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onImmunityEvent, timepoint, target, 4);

                        var bmg = BattleManager.shared();
                        if (bmg.replaydata)
                        {
                            bmg.replaydata.pushAction(timepoint, BattleEvent.onImmunityEvent, [timepoint, target, 4]);
                        }

                        //如果是伤害吸收，则需要减掉盾的hp
                        if (damage < ske.buffEffVal)
                        {
                            //如果盾的血大于伤害，则返回全部吸收
                            rtn = damage;
                            statShare = statShare.filter(function(r) { return !r[2]; });
                            statShare.push([ac.actor, damage]);
                            changeEff.push(ske);
                            changeEffVal.push(ske.buffEffVal - damage);
                            allxishou = true;
                            break;
                        } else
                        {
                            //如果盾的血量无法支持全部吸收，则减掉当前盾的免伤
                            rtn += ske.buffEffVal;
                            statShare.push([ac.actor, ske.buffEffVal]);

                            //伤害仅剩下去掉免伤的部分
                            damage -= ske.buffEffVal;

                            changeEff.push(ske);
                            changeEffVal.push(0);
                        }

                    }
                }
            }
        }

        rtn = Math.ceil(rtn);

        if (isimmunity)
        {
            rtn = -1;
            if (iswudi)
            {
                rtn = -2;
            }
        } else
        {
            //如果没有免疫buff，则改变buff状态值
            for (var i = 0; i < changeEff.length; i++)
            {
                changeEff[i].buffEffVal = changeEffVal[i];
                //如果伤害吸收已失效，则删除之
                if (changeEff[i].buffEffVal == 0)
                {
                    changeEff[i].removePoint = timepoint;
                    BonTuongTalents.shieldBroken(actor, target, changeEff[i], timepoint);
                }
            }
            //            if(rtn<0){
            //                //防御已被减成负数
            //                rtn = 0;
            //            }
        }

        if (allxishou)
        {
            target.allxishou = true;
        }

        return { v: rtn, n: needsp, a: statShare };
    },

    /**
     * 判断暴击
     * @param actor
     * @param rate
     * @returns {boolean}
     */
    canCrit: function(actor, rate, isPhyisc) {
        var rdn = actor.getRdn(100);
        if (isPhyisc)
        {
            rate += actor.hasPhysicCrit() * 100;
        } else
        {
            rate += actor.hasMagicCrit() * 100;
        }
        if (rdn < rate)
        {
            return true;
        }
        return false;
    },

    /**
     * 恢复buff带来的影响
     * @param target
     * @param ske
     * @param timepoint
     * @param skill
     */
    resumeBuff: function(target, ske, timepoint, skill) {
        HakuTalentMechanics.thawed(target, ske, timepoint, skill);

        var bs = ske.buffStatus;
        //最大血量buff
        if (bs == SKILLEFFECT_MAXHP || bs == SKILLEFFECT_MAXHP_EX)
        {
            if (ske.buffEffVal2 == 0)
            {
                target.setMaxHp(target.getMaxHp() - ske.buffEffVal);
                target.setHp(Math.max(target.getHp() - ske.buffEffVal, 1));
            } else
            {
                target.setMaxHp(target.getMaxHp() / (1 + ske.buffEffVal));
                target.setHp(Math.max(target.getHp() / (1 + ske.buffEffVal), 1));
            }
        }

        //法攻
        else if (bs == SKILLEFFECT_MAGICDMGUP)
        {
            if (ske.buffEffVal2 == 0)
            {
                target.magicDmg -= ske.buffEffVal;
            } else
            {
                var toles = (1 + ske.buffEffVal);
                if (toles == 0)
                {
                    target.magicDmg = target.hero.magicDmg;
                } else
                {
                    target.magicDmg /= (1 + ske.buffEffVal);
                }
            }
        }

        //法防
        else if (bs == SKILLEFFECT_MAGICDEFUP)
        {
            if (ske.buffEffVal2 == 0)
            {
                target.magicDef -= ske.buffEffVal;
            } else
            {
                var toles = (1 + ske.buffEffVal);
                if (toles == 0)
                {
                    target.magicDef = target.hero.magicDef;
                } else
                {
                    target.magicDef /= (1 + ske.buffEffVal);
                }
            }
        }

        //物攻
        else if (bs == SKILLEFFECT_PHYSICDMGUP)
        {
            if (ske.buffEffVal2 == 0)
            {
                target.physicDmg -= ske.buffEffVal;
            } else
            {
                var toles = (1 + ske.buffEffVal);
                if (toles == 0)
                {
                    target.physicDmg = target.hero.physicDmg;
                } else
                {
                    target.physicDmg /= (1 + ske.buffEffVal);
                }
            }
        }

        //物防
        else if (bs == SKILLEFFECT_PHYSICDEFUP)
        {
            if (ske.buffEffVal2 == 0)
            {
                target.physicDef -= ske.buffEffVal;
            } else
            {
                var toles = (1 + ske.buffEffVal);
                if (toles == 0)
                {
                    target.physicDef = target.hero.physicDef;
                } else
                {
                    target.physicDef /= toles;
                }
            }
        }

        //攻击速度
        else if (bs == SKILLEFFECT_ATTACKSPEEDUP)
        {
            var oldspeed = target.attackSpeed;
            if (ske.buffEffVal2 == 0)
            {
                target.attackSpeed -= ske.buffEffVal;
            } else
            {
                target.attackSpeed = LeeTalents.scaleSpeed(target, 1 + ske.buffEffVal, true);
            }

            //攻击速度改变，需要重新计算冷却时间
            if (target.roundCoolDown > 0)
            {
                var rc = target.roundCoolDown;
                var newrc = Math.floor(rc * (oldspeed / target.attackSpeed));
                target.roundCoolDown = newrc;
                LeeTalents.clampCooldown(target);
            }
        }

        //不死
        else if (bs == SKILLEFFECT_UNDEAD)
        {
            //被动技能，无需处理
        }


        //恢复buff限制
        else if (bs == SKILLEFFECT_BUFFLIMIT)
        {
            var acts = target.actions;
            for (var i = 0; i < acts.length; i++)
            {
                var ssssk = acts[i].skill;
                for (var j = 1; j <= 3; j++)
                {
                    var theske = ssssk.effects[j - 1];
                    if (!theske.isactive && theske.limited)
                    {
                        theske.isactive = true;
                        delete theske.limited;
                        if (theske.maxhpresume && theske.maxhpresume > 0)
                        {
                            target.setMaxHp(target.getMaxHp() + theske.maxhpresume);
                            target.setHp(target.getHp() + theske.maxhpresume);
                        }
                        if (theske.pdmgresume && theske.pdmgresume > 0)
                        {
                            stat_add(target, "physicDmg", theske.pdmgresume);
                        }
                        if (theske.pdefresume && theske.pdefresume > 0)
                        {
                            stat_add(target, "physicDef", theske.pdefresume);
                        }
                        if (theske.mdmgresume && theske.mdmgresume > 0)
                        {
                            stat_add(target, "magicDmg", theske.mdmgresume);
                        }
                        if (theske.mdefresume && theske.mdefresume > 0)
                        {
                            stat_add(target, "magicDef", theske.mdefresume);
                        }
                        if (theske.atkspresume && theske.atkspresume > 0)
                        {
                            target.attackSpeed += theske.atkspresume;
                        }
                    }
                }
            }
        }

        //广播buff消失(如果时间不等则表示是buff非一次性效果)
        if (ske.startCountPoint < ske.removePoint)
        {
            var bmg = BattleManager.shared();
            //特殊处理，如果是20324的技能，则换成20325广播
            if (skill.config.id == 20324)
            {
                var skillclone = skill.clone();
                skillclone.config = Config.skill[20325];
                skillclone.id = 20325;
                EventDispatcher.shared().dispatchEvent(BattleEvent.onBuffEnd, timepoint, target, skillclone);

                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onBuffEnd, [timepoint, target, skillclone]);
                }

            } else
            {

                //检查target身上是否有另一个同id的技能buff，有则不广播失效事件
                var hassamebuff = target.hasSameBuff(skill);

                if (!hassamebuff)
                {
                    EventDispatcher.shared().dispatchEvent(BattleEvent.onBuffEnd, timepoint, target, skill);
                    if (bmg.replaydata)
                    {
                        bmg.replaydata.pushAction(timepoint, BattleEvent.onBuffEnd, [timepoint, target, skill]);
                    }
                } else
                {
                    if (bmg && bmg.openlog)
                    {
                        cc.log("buffID:" + skill.config.id + "buff已过期，但因有相同buff存在而不广播");
                    }
                }
            }

            //如果是魅惑类型的buff,则需要清空单位想法
            if (bs == SKILLEFFECT_CHARM)
            {
                target.removeIdea();
            }

            if (bmg && bmg.openlog)
            {
                cc.log("[" + timepoint + "] >>【" + target.hero.config.name + "(id:" + target.id + ")】受到的BUFF技能 == " + skill.config.name + " == 已过期（自然）");
            }
        }

    },

    /**
     * 移除消失的buff
     * @param unit
     */
    removeDissapearBuff: function(unit) {
        var acts = unit.actions;
        if (acts.length == 0)
        {
            return;
        }
        for (var i = 0; i < acts.length; i++)
        {
            var act = acts[i];
            var sk = act.skill;
            var isthisact = false;
            var ske = null;
            for (var j = 0; j < sk.effects.length; j++)
            {
                ske = sk.effects[j];
                if (ske.isactive && ske.buffStatus == SKILLEFFECT_DISSAPEAR)
                {
                    isthisact = true;
                    break;
                }
            }

            if (isthisact)
            {
                unit.actions.splice(i, 1);
                break;
            }
        }
    },


    undeadActive: function(actor, timepoint) {
        var udske = actor.hasUnDead();
        if (udske != null)
        {
            if (udske.removePoint >= _timemax_)
            {
                //如果有不死buff,则将buff移除时间设置制不死buff结束时间，并在移除时杀死目标
                var topos = udske.buffEffVal2 + timepoint;
                udske.removePoint = topos;

                var bmg = BattleManager.shared();
                if (bmg && bmg.openlog)
                {
                    cc.log(actor.hero.config.name + "触发了不死，持续到" + topos);
                }

                //设置该buff的其他到期时间
                for (var i = 0; i < actor.actions.length; i++)
                {
                    var act = actor.actions[i];
                    var sk = act.skill;
                    var isudsk = false;
                    for (var j = 0; j < sk.effects.length; j++)
                    {
                        var ske = sk.effects[j];
                        if (ske.isactive && ske.buffStatus == SKILLEFFECT_UNDEAD)
                        {
                            isudsk = true;
                            break;
                        }
                    }

                    if (isudsk)
                    {
                        if (sk.effects[0].isactive)
                        {
                            sk.effects[0].removePoint = topos;
                        }
                        if (sk.effects[1].isactive)
                        {
                            sk.effects[1].removePoint = topos;
                        }
                        if (sk.effects[2].isactive)
                        {
                            sk.effects[2].removePoint = topos;
                        }
                    }
                }



                //20325 抛此buffid用于表现
                var playsk = new Skill(Config.skill[20325]);
                EventDispatcher.shared().dispatchEvent(BattleEvent.onBuffStart, timepoint, actor, playsk);

                var bmg = BattleManager.shared();
                if (bmg.replaydata)
                {
                    bmg.replaydata.pushAction(timepoint, BattleEvent.onBuffStart, [timepoint, actor, playsk]);
                }
            }
            actor.setHp(8);
            actor.alreadyDead = false;
        }
    }
});

var actionGeneraterInstance = null;

BattleActionGenerater.instance = function() {
    BattleStats.install();
    HiruzenTalents.install();
    BonTuongTalents.install();
    MeiTalents.install();
    MuTalents.install();
    OrochimaruTalents.install();
    DeidaraTalents.install();
    LeeTalents.install();

    if (!actionGeneraterInstance)
    {
        actionGeneraterInstance = new BattleActionGenerater();
    }
    return actionGeneraterInstance;
}

BattleActionGenerater.destroyInstance = function() {

    delete actionGeneraterInstance;
    actionGeneraterInstance = null;
};



/* Haku talent mechanics v2. Appended by tools/prepare-haku-full.cjs. */
var HakuTalentMechanics = {
    balance: function(kind, level) {
        var raw = ConfigGlobalVar.HAKU_TALENT_BALANCE;
        if (this._balanceSource !== raw) {
            this._balanceData = JSON.parse(raw);
            this._balanceSource = raw;
        }
        var row = this._balanceData[kind][Math.max(1, Math.min(6, level)) - 1];
        if (!row) throw new Error("Invalid Haku talent level");
        return row;
    },
    describe: function(skill) {
        var row = this.balance(skill.config.id == 40191 ? "counter" : "frost", skill.getLevel());
        return skill.config.intro2.replace(/\$\{haku_damage\}/g, Math.round(row.damage * 100) + "%")
            .replace(/\$\{haku_chance\}/g, Math.round(row.chance * 100) + "%")
            .replace(/\$\{haku_cd\}/g, String(row.cooldown / 1000));
    },
    selected: function(actor, id) {
        if (!actor || !actor.hero || actor.hero.config.id != 10190 || actor.getHp() <= 0) return null;
        // PvE clones and replay decoding retain the chosen skill in the battle
        // list, but do not retain Hero._selTfSkill.
        var skills = actor.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },
    value: function(skill, field) {
        return skill.config.getValByKey(field + "_base") + (skill.getLevel() - 1) * skill.config.getValByKey(field + "_inc");
    },
    event: function(name, time, unit, skill) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, skill);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, skill]);
    },
    queue: function(generator, actor, target, id, level, time) {
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(level);
        // Null appendTargets: auxiliary actions never advance cooldowns or spend energy.
        return generator.generateLogic(actor, {skill: skill}, target, null, time, [], [], 0, null);
    },
    beforeCast: function(generator, actor, idea, time) {
        // Shared by all hits/targets/clones of this incoming cast.
        actor._hakuHitRef = {seen: []};
        if (!actor || !actor.hero || actor.hero.config.id != 10190 ||
            !idea.skill || (idea.skill.config.id != 20191 && idea.skill.config.id != 30191)) return;
        if (!actor._hakuLife) actor._hakuLife = {};
        actor._hakuCastRef = {life: actor._hakuLife, seen: []};
    },
    amplify: function(actor, effect, time) {
        // The old ultimate-triggered mirror bonus was replaced by counterattack.
    },
    effectValue: function(skill, index, value) {
        if (skill.config.id == 40195 && index == 1) return this.balance("counter", skill.getLevel()).damage;
        return value;
    },
    blockCounter: function(action) {
        return action.skill.config.id == 40195 && (action.actor.getHp() <= 0 || action.target.getHp() <= 0 || action.actor.outbattle || action.target.outbattle);
    },
    onIncoming: function(generator, action, effect, index, time, model) {
        var owner = action.target, attacker = action.actor, talent = this.selected(owner, 40191);
        if (!talent || !attacker || attacker === owner || attacker.getHp() <= 0 || attacker.outbattle || action.skill.config.id == 40195 ||
            effect.immunityType || effect.magicDmg + effect.physicDmg <= 0 || action.skill.config.getValByKey("type") == SKILLTYPE_PASSIVE) return;
        var type = action.skill.config.getValByKey("var_" + index + "_effect");
        if (type != 1 && type != 2 && type != 25 && type != 43) return;
        if (BattleAI.shared().isAgUnit(model, owner) == BattleAI.shared().isAgUnit(model, attacker)) return;
        var ref = action._hakuHitRef;
        if (!ref || ref.seen.indexOf(owner) >= 0) return;
        ref.seen.push(owner);
        if ((owner._hakuCounterReadyAt || 0) > time) return;
        var row = this.balance("counter", talent.getLevel());
        if (owner.getRdn(100) >= Math.round(row.chance * 100)) return;
        owner._hakuCounterReadyAt = time + row.cooldown;
        var counter = this.queue(generator, owner, attacker, 40195, talent.getLevel(), time);
        if (counter) this.event(BattleEvent.onCast, time, owner, counter);
    },
    marker: function(actor, target, time) {
        var skill = new Skill(Config.skill[40193]);
        skill.setLevel(1);
        var effect = skill.effects[1];
        effect.isactive = true;
        effect.doEffStarted = true;
        effect.startCountPoint = time;
        effect.removePoint = time + 180000;
        effect.buffStatus = 69; // Hàn Ấn: presentation marker, no stat/control effect.
        effect.buffEffVal = 1;
        var action = new BattleAction();
        action.actor = actor;
        action.target = target;
        action.skill = skill;
        action.casterAction = false;
        target.addBattleAction(action);
        this.event(BattleEvent.onBuffStart, time, target, skill);
        return action;
    },
    consumeMarker: function(target, action, time) {
        var effect = action.skill.effects[1];
        effect.isactive = false;
        effect.doEffStarted = false;
        effect.removePoint = time;
        if (!target.hasSameBuff(action.skill)) this.event(BattleEvent.onBuffEnd, time, target, action.skill);
    },
    onHit: function(generator, action, effect, time) {
        var actor = action.actor, target = action.target, ref = action._hakuCastRef;
        var talent = this.selected(actor, 40192);
        if (!talent || !ref || ref.life !== actor._hakuLife || !target || target.id < 0 || target.getHp() <= 0 ||
            (action.skill.config.id != 20191 && action.skill.config.id != 30191) ||
            effect.immunityType || effect.physicDmg + effect.magicDmg <= 0 || ref.seen.indexOf(target) >= 0) return;
        ref.seen.push(target);
        var marks = target._hakuMarks || (target._hakuMarks = []), mark = null;
        for (var i = marks.length - 1; i >= 0; i--) {
            if (!marks[i].action.skill.effects[1].isactive || target.actions.indexOf(marks[i].action) < 0) marks.splice(i, 1);
            else if (marks[i].owner === actor) mark = marks[i];
        }
        if (!mark) {
            marks.push({owner: actor, action: this.marker(actor, target, time)});
            return;
        }
        this.consumeMarker(target, mark.action, time);
        marks.splice(marks.indexOf(mark), 1);
        this.queue(generator, actor, target, 40194, talent.getLevel(), time);
    },
    blockFreeze: function(action, index, time) {
        if (action.skill.config.id != 40194 || index != 2) return false;
        var target = action.target;
        var frozen = target._hakuFreezeEffect;
        var protectedUntil = Math.max(target._hakuFreezeUntil || 0, frozen ? frozen.removePoint + 2000 : 0);
        return !!(target.isBoss || target.isboss || protectedUntil > time);
    },
    resolved: function(generator, action, index, time, model) {
        var effect = action.skill.effects[index - 1];
        this.onIncoming(generator, action, effect, index, time, model);
        if (index == 1) this.onHit(generator, action, effect, time);
        if (action.skill.config.id == 40194 && index == 2 && effect.isactive && effect.buffStatus == 5 && !effect.immunityType) {
            // Two seconds frozen, then two seconds protected against this talent only.
            action.target._hakuFreezeEffect = effect;
        }
    },
    thawed: function(target, effect, time, skill) {
        if (skill.config.id != 40194 || effect.buffStatus != 5) return;
        target._hakuFreezeUntil = time + 2000;
        target._hakuFreezeEffect = null;
    },
    reset: function(unit, clearActions) {
        if (!clearActions) return;
        unit._hakuMarks = [];
        unit._hakuLife = {};
        unit._hakuCastRef = null;
        unit._hakuFreezeUntil = 0;
        unit._hakuFreezeEffect = null;
        unit._hakuHitRef = null;
        unit._hakuCounterReadyAt = 0;
    }
};




/* Orochimaru selectable talents. */
var OrochimaruTalents = {
    install: function() {
        if (this.installed) return;
        var proto = BattleUnit.prototype, self = this;
        var kill = proto.killHp, heal = proto.healHp, process = proto.onProcess, clone = proto.clone;
        proto.killHp = function(damage) {
            if (!(damage > 0) || this.hero.config.id != 10110) return kill.call(this, damage);
            var time = BattleManager.shared().battleTime();
            if (self.immune(this, time)) return;
            var talent = !this._oroShed && this.getHp() > 0 && self.selected(this, 40111);
            var remaining = this.getHp() - damage;
            if (!talent || remaining >= this.getMaxHp() * 0.30) return kill.call(this, damage);
            this._oroShed = true;
            if (remaining <= 0) { BattleStats.lost(this, this.getHp() - 1); this.setHp(1); }
            else kill.call(this, damage);
            self.shed(this, talent, time);
        };
        proto.healHp = function(amount) {
            var curse = this._oroCurse;
            if (curse && amount > 0 && BattleManager.shared().battleTime() < curse.until) {
                amount *= 1 - curse.reduction;
            }
            return heal.call(this, amount);
        };
        proto.onProcess = function(manager, time, step) {
            if (this._oroPoison || this._oroCurse || this._oroVisuals) self.tick(this, time, manager.battleModle);
            return process.call(this, manager, time, step);
        };
        proto.clone = function() {
            var copy = clone.apply(this, arguments);
            if (this._oroShed) copy._oroShed = true;
            return copy;
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit || !unit.hero || unit.hero.config.id != 10110) return null;
        if (typeof FourHeroTalents !== "undefined") return FourHeroTalents.selected(unit, id);
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    value: function(skill, field) {
        var level = typeof FourHeroTalents === "undefined" ? skill.getLevel() - 1 : FourHeroTalents.level(skill);
        return skill.config.getValByKey(field + "_base") + level * skill.config.getValByKey(field + "_inc");
    },

    immune: function(unit, time) {
        return time < unit._oroImmuneUntil;
    },

    execute: function(unit, time) {
        if (this.immune(unit, time)) return true;
        if (unit._oroShed || !this.selected(unit, 40111)) return false;
        unit.killHp(unit.getHp());
        return true;
    },

    shed: function(unit, skill, time) {
        this.cleanse(unit, time);
        var hp = unit.getHp();
        // The talent heals a fixed fraction after cleansing, including cleansing anti-heal.
        unit.setHp(hp + this.value(skill, "var_1") * unit.getMaxHp());
        BattleStats.healed(unit, unit, unit.getHp() - hp);
        this.event(BattleEvent.onHeal, time, unit, -Math.floor(unit.getHp() - hp));
        unit._oroImmuneUntil = time + skill.config.getValByKey("time") +
            (skill.getLevel() - 1) * skill.config.getValByKey("time_inc");
        this.visual(unit, 47111, time);
    },

    cleanse: function(unit, time) {
        var generator = BattleActionGenerater.instance();
        unit.removeAllDebuffEx();
        var remaining = unit.actions.slice();
        for (var i = 0; i < remaining.length; i++) {
            var act = remaining[i], effects = act.skill.effects;
            for (var j = 0; j < effects.length; j++) {
                var effect = effects[j], status = effect.buffStatus;
                if (!effect.isactive || !effect.doEffStarted) continue;
                if ([SKILLEFFECT_PHYSICDMGPERTIME, SKILLEFFECT_MAGICDMGPERTIME, SKILLEFFECT_FIRED,
                    SKILLEFFECT_LETHAL, SKILLEFFECT_PUSH, SKILLEFFECT_DRAG, SKILLEFFECT_KNOCFLY].indexOf(status) < 0 &&
                    !(status == SKILLEFFECT_POWERLIMIT && act.actor !== unit)) continue;
                effect.isactive = false;
                generator.resumeBuff(unit, effect, time, act.skill);
                effect.doEffStarted = false;
                effect.removePoint = time;
            }
        }
        if (unit.hpresume > 0) unit.resetHpresume();
        if (unit.mpresume < 0) unit.resetMpresume();
        unit.willKillHp = unit.willKillHpPoint = 0;
        unit.pushstiffpoint = 0;
        this.clearPoison(unit, time);
        unit._oroCurse = null;
        this.endVisual(unit, 47112, time);
    },

    afterHit: function(action, effect, type, time, model) {
        var actor = action.actor, target = action.target;
        var talent = this.selected(actor, 40112);
        if (!talent || target.id <= 0 || target.getHp() <= 0 || effect.immunityType ||
            effect.physicDmg + effect.magicDmg <= 0 ||
            [SKILLEFFECT_PHYSICDAMAGE, SKILLEFFECT_MAGICDAMAGE, SKILLEFFECT_FIREDAMAGE, SKILLEFFECT_SHUANGSHIQUAN].indexOf(type) < 0 ||
            actor === target || BattleAI.shared().isAgUnit(model, actor) === BattleAI.shared().isAgUnit(model, target)) return;
        var poison = target._oroPoison;
        if (poison && time >= poison.until) {
            this.tick(target, time, model);
            if (target.getHp() <= 0) return;
            poison = target._oroPoison;
        }
        if (!poison) poison = target._oroPoison = {stacks: 0, next: time + 1000};
        poison.actor = actor;
        poison.talent = talent;
        poison.until = time + 4000;
        var previous = poison.stacks;
        poison.stacks = Math.min(5, previous + 1);
        if (poison.stacks >= 5 && time >= (target._oroCurseReadyAt || 0)) {
            this.curse(target, poison, time, model);
        } else if (previous !== poison.stacks) {
            if (previous) this.endVisual(target, 47120 + previous, time);
            this.visual(target, 47120 + poison.stacks, time, 4000);
        } else if (target._oroVisuals && target._oroVisuals[47120 + poison.stacks]) {
            target._oroVisuals[47120 + poison.stacks].end = poison.until;
        }
    },

    clearPoison: function(unit, time) {
        var poison = unit._oroPoison;
        if (!poison) return;
        unit._oroPoison = null;
        if (poison.stacks) this.endVisual(unit, 47120 + poison.stacks, time);
    },

    curse: function(unit, poison, time, model) {
        this.clearPoison(unit, time);
        unit._oroCurseReadyAt = time + 8000;
        unit._oroCurse = {until: time + 4000, reduction: this.value(poison.talent, "var_2")};
        var action = new BattleAction();
        action.actor = poison.actor;
        action.target = unit;
        action.skill = new Skill(Config.skill[47112]);
        action.skill.setLevel(poison.talent.getLevel());
        var effect = action.skill.effects[0];
        effect.isactive = true;
        effect.startCountPoint = time;
        var duration = action.skill.config.getValByKey("time") +
            (action.skill.getLevel() - 1) * action.skill.config.getValByKey("time_inc");
        BattleActionGenerater.instance().countSkillEffectByAction(action, 1, model, time);
        if (effect.isactive && effect.buffStatus == SKILLEFFECT_SILENT) {
            unit.addBattleAction(action);
            this.event(BattleEvent.onBuffStart, time, unit, action.skill);
        } else {
            this.visual(unit, 47112, time, duration);
        }
    },

    tick: function(unit, time, model) {
        if (unit._oroCurse && time >= unit._oroCurse.until) unit._oroCurse = null;
        var poison = unit._oroPoison;
        if (poison && unit.getHp() <= 0) this.clearPoison(unit, time);
        else if (poison) {
            var generator = BattleActionGenerater.instance();
            while (time >= poison.next && poison.next <= poison.until && unit.getHp() > 0) {
                poison.next += 1000;
                var damage = poison.stacks * this.value(poison.talent, "var_1") * poison.actor.physicDmg;
                if (damage > 0 && !this.immune(unit, time)) {
                    var statTick = damage, block = generator.physicBuffCounter(poison.actor, unit, model, time, damage);
                    if (block && block.v < 0) continue;
                    damage = Math.max(0, damage - (block && block.v || 0));
                    if (unit.allxishou) { unit.allxishou = false; damage = 0; }
                    if (block) BattleStats.split(unit, statTick - damage, block.a);
                    if (damage > 0) {
                        var actual = Math.min(damage, unit.getHp());
                        unit.killHp(damage);
                        poison.actor.dmgTotal += actual;
                        this.event(BattleEvent.onHeal, time, unit, Math.floor(actual));
                        if (unit.getHp() <= 0) generator.undeadActive(unit, time);
                    }
                }
                if (unit._oroPoison !== poison) break;
            }
            if (unit._oroPoison === poison) {
                if (time >= poison.until || unit.getHp() <= 0) this.clearPoison(unit, time);
                else if (poison.stacks >= 5 && time >= (unit._oroCurseReadyAt || 0)) this.curse(unit, poison, time, model);
            }
        }
        var visuals = unit._oroVisuals;
        if (!visuals) return;
        for (var id in visuals) {
            if (time >= visuals[id].end) this.endVisual(unit, id, time);
        }
    },

    visual: function(unit, id, time, duration) {
        this.endVisual(unit, id, time);
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        var visuals = unit._oroVisuals || (unit._oroVisuals = {});
        visuals[id] = {skill: skill, end: time + (duration || skill.config.getValByKey("time"))};
        this.event(BattleEvent.onBuffStart, time, unit, skill);
    },

    endVisual: function(unit, id, time) {
        var visuals = unit._oroVisuals, visual = visuals && visuals[id];
        if (!visual) return;
        delete visuals[id];
        this.event(BattleEvent.onBuffEnd, time, unit, visual.skill);
    },

    event: function(name, time, unit, value) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, value);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, value]);
    }
};
/* End Orochimaru talents. */

/* Deidara selectable talents. */
var DeidaraTalents = {
    install: function() {
        if (this.installed) return;
        var process = BattleUnit.prototype.onProcess;
        BattleUnit.prototype.onProcess = function(manager, time, step) {
            if (this._clayBombs) DeidaraTalents.tick(this, time, manager.battleModle);
            if (this._clayCorpse && time >= this._clayCorpse.end) {
                DeidaraTalents.event(BattleEvent.onBuffEnd, time, this, this._clayCorpse.skill);
                this._clayCorpse = null;
            }
            var result = process.call(this, manager, time, step);
            if (this._clayBombs && this.getHp() <= 0) DeidaraTalents.tick(this, time, manager.battleModle);
            return result;
        };
        var clone = BattleAction.prototype.clone;
        BattleAction.prototype.clone = function() {
            var copy = clone.call(this);
            copy._clayCast = this._clayCast;
            return copy;
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit || !unit.hero || unit.hero.config.id != 10310) return null;
        if (unit.hero.isTfDual && unit.hero.isTfDual()) {
            var primary = unit.hero.getSelTfSkill();
            if (!primary || primary.config.id != id) return null;
        }
        if (typeof FourHeroTalents !== "undefined") return FourHeroTalents.selected(unit, id);
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    value: function(skill, field) {
        var level = typeof FourHeroTalents !== "undefined" ? FourHeroTalents.level(skill)
            : Math.max(0, Math.min(5, skill.getLevel() - 1));
        return skill.config.getValByKey(field + "_base") + level * skill.config.getValByKey(field + "_inc");
    },

    afterHit: function(action, effect, oldHp, time, model) {
        var target = action.target;
        if (target.id <= 0) return;
        if (oldHp > 0 && target.getHp() <= 0 && target._clayBombs) this.tick(target, time, model);
        var actor = action.actor;
        if (!actor.hero || actor.hero.config.id != 10310 || !this.enemy(actor, target, model) ||
            oldHp <= 0 || effect.physicDmg + effect.magicDmg <= 0) return;
        if (target.getHp() <= 0) {
            var art = this.selected(actor, 40312);
            if (art && (!action._clayBlast || action._clayBlast.chain) && !target.calledUnit &&
                !target.isClone && !target.isSummon) {
                var chain = action._clayBlast ? action._clayBlast.chain : {
                    remaining: art.getLevel() >= 6 ? 3 : art.getLevel() >= 3 ? 2 : 1
                };
                if (action._clayBlast && chain.remaining <= 0) return;
                if (action._clayBlast) chain.remaining--;
                this.corpse(actor, target, art, chain, time, model);
            }
            return;
        }
        if (action._clayBlast || effect.immunityType) return;
        var talent = this.selected(actor, 40311);
        if (!talent) return;
        var id = action.skill.config.id;
        var normal = id == 10310;
        var plus = actor.hero.quality && actor.hero.quality.quality >= 18;
        if (!normal && (!plus || [20312, 30312, 20313, 20316, 20311, 30311].indexOf(id) < 0)) return;
        var cast = action._clayCast;
        if (cast) {
            if (cast.indexOf(target) >= 0) return;
            cast.push(target);
        }
        var tracks = target._clayBombs || (target._clayBombs = []);
        var track = null;
        for (var i = 0; i < tracks.length; i++) {
            if (tracks[i].actor === actor) { track = tracks[i]; break; }
        }
        if (!track) {
            track = {actor: actor, last: -Infinity, bombs: [], visuals: {}, loop: 0};
            tracks.push(track);
        }
        var high = talent.getLevel() >= 6;
        if (track.bombs.length >= (high ? 4 : 3) || time - track.last < 1500) return;
        var chance = normal ? this.value(talent, "var_1") :
            Config.skill[40313].getValByKey("var_3_base") +
            (talent.getLevel() - 1) * Config.skill[40313].getValByKey("var_3_inc");
        if (actor.getRdn(100) >= Math.round(100 * chance)) return;
        track.last = time;
        track.bombs.push({expires: time + talent.config.getValByKey("time"), coefficient: this.value(talent, "var_2"), radius: high ? 160 : 120});
        var fall = this.visual(target, track, 47310 + track.bombs.length, time);
        track.loopAt = time + fall.config.getValByKey("time");
    },

    enemy: function(actor, target, model) {
        return actor !== target && BattleAI.shared().isAgUnit(model, actor) !== BattleAI.shared().isAgUnit(model, target);
    },

    visual: function(unit, track, id, time, loop) {
        this.endVisual(unit, track, id, time);
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        track.visuals[id] = {skill: skill, end: loop ? Infinity : time + skill.config.getValByKey("time")};
        this.event(BattleEvent.onBuffStart, time, unit, skill);
        return skill;
    },

    event: function(event, time, unit, skill) {
        EventDispatcher.shared().dispatchEvent(event, time, unit, skill);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, event, [time, unit, skill]);
    },

    endVisual: function(unit, track, id, time) {
        var visual = track.visuals[id];
        if (!visual) return;
        delete track.visuals[id];
        this.event(BattleEvent.onBuffEnd, time, unit, visual.skill);
    },

    updateLoop: function(target, track, time) {
        var next = track.bombs.length ? 47316 + track.bombs.length : 0;
        if (track.loop === next) return;
        if (track.loop) this.endVisual(target, track, track.loop, time);
        track.loop = next;
        if (next) this.visual(target, track, next, time, true);
    },

    tick: function(target, time, model) {
        var tracks = target._clayBombs;
        for (var i = 0; i < tracks.length; i++) {
            var track = tracks[i];
            for (var id in track.visuals) {
                if (time >= track.visuals[id].end) this.endVisual(target, track, id, time);
            }
            while (track.bombs.length && (target.getHp() <= 0 || time >= track.bombs[0].expires)) {
                // Remove before dealing damage so a lethal bomb can detonate the rest immediately.
                var bomb = track.bombs.shift();
                this.updateLoop(target, track, time);
                this.visual(target, track, 47315, time);
                this.blast(track.actor, target, 47315, bomb.coefficient * track.actor.magicDmg, bomb.radius, null, time, model);
            }
            if (time >= track.loopAt) this.updateLoop(target, track, time);
        }
    },

    corpse: function(actor, target, talent, chain, time, model) {
        var skill = new Skill(Config.skill[47316]);
        skill.setLevel(1);
        target._clayCorpse = {skill: skill, end: time + skill.config.getValByKey("time")};
        // The death effect is emitted while the target's battle sprite still exists.
        this.event(BattleEvent.onBuffStart, time, target, skill);
        var cap = (talent.getLevel() >= 6 ? 4 : this.value(talent, "var_2")) * actor.magicDmg;
        this.blast(actor, target, 47316, Math.min(cap, this.value(talent, "var_1") * target.getMaxHp()), 200, chain, time, model);
    },

    blast: function(actor, center, id, damage, radius, chain, time, model) {
        if (damage <= 0) return;
        var generator = BattleActionGenerater.instance();
        var position = center.getCurPosition().x;
        var enemyGroup = BattleAI.shared().isAgUnit(model, actor) ? model.defenceGroup : model.attackGroup;
        var enemies = enemyGroup.slice();
        for (var i = 0; i < enemies.length; i++) {
            var enemy = enemies[i];
            if (enemy.getHp() <= 0 || enemy.outbattle || Math.abs(position - enemy.getCurPosition().x) > radius) continue;
            var action = new BattleAction();
            action.actor = actor;
            action.target = enemy;
            action.skill = new Skill(Config.skill[id]);
            action.skill.setLevel(1);
            action._clayBlast = {damage: damage, chain: chain};
            var effect = action.skill.effects[0];
            effect.isactive = true;
            effect.startCountPoint = time;
            generator.countSkillEffectByAction(action, 1, model, time);
            this.event(BattleEvent.onHurt, time, enemy, action);
        }
    }
};
/* End Deidara talents. */

/* Rock Lee's selectable talents. */
var LeeTalents = {
    selected: function(unit) {
        if (!unit.hero || unit.hero.config.id != 10070) return null;
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && (skill.config.id == 40071 || skill.config.id == 40072) &&
                skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    install: function() {
        if (this.installed) return;
        var proto = BattleUnit.prototype;
        var process = proto.onProcess;
        var reset = proto.reset;
        var increase = proto.roundIncrease;
        var faint = proto.hasFaintBuff;
        var clone = BattleAction.prototype.clone;
        BattleAction.prototype.clone = function() {
            var copy = clone.call(this);
            copy._leeCast = this._leeCast;
            return copy;
        };
        proto.onProcess = function(manager, time, step) {
            LeeTalents.update(this, time);
            return process.call(this, manager, time, step);
        };
        proto.reset = function(clearActions) {
            var state = this._lee;
            if (state) {
                LeeTalents.clearVisuals(this, BattleManager.shared().battleTime());
                this._lee = this.getHp() <= 0 ? {
                    skill: state.skill, openingPlayed: state.openingPlayed, rushed: state.rushed,
                    gate: 0, visuals: {}
                } : null;
            }
            return reset.call(this, clearActions);
        };
        proto.roundIncrease = function() {
            increase.call(this);
            if (this._lee && this._lee.skill.config.id == 40071) {
                this.roundCoolDown = Math.max(300, this.roundCoolDown);
            }
        };
        proto.hasFaintBuff = function(time) {
            var state = this._lee;
            return !!(state && time >= state.stunFrom && time < state.stunFrom + 1000) || faint.call(this, time);
        };
        this.installed = true;
    },

    update: function(unit, time) {
        if (unit.getHp() <= 0 || unit.outbattle) return;
        var state = unit._lee;
        if (state === undefined || state === null) {
            var skill = this.selected(unit);
            state = unit._lee = skill ? {skill: skill, gate: 0, visuals: {}, start: 0} : false;
        }
        if (!state) return;
        if (state.start === undefined) state.start = time;
        for (var id in state.visuals) {
            if (state.visuals[id].end <= time) this.endVisual(unit, id, time);
        }
        if (state.skill.config.id == 40072) {
            if (!state.openingPlayed && this.inMeleeRange(unit)) {
                state.openingPlayed = true;
                state.dodgeUntil = time + (state.skill.getLevel() >= 6 ? 9000 : state.skill.config.getValByKey("time"));
                this.visual(unit, 47081, time);
            }
            return;
        }
        var gate = Math.min(8, Math.floor((time - state.start) / 3000));
        if (!state.rushed && state.gate < 8 && unit.getHp() < unit.getMaxHp() / 2) {
            state.rushed = true;
            gate = 8;
        }
        if (gate <= state.gate) return;
        var oldSpeed = unit.attackSpeed;
        var bonus = gate * HakuTalentMechanics.value(state.skill, "var_2");
        unit.attackSpeed += bonus - (state.speedBonus || 0);
        state.speedBonus = bonus;
        if (unit.roundCoolDown > 0) {
            unit.roundCoolDown = Math.floor(unit.roundCoolDown * oldSpeed / unit.attackSpeed);
            this.clampCooldown(unit);
        }
        if (state.gate) this.endVisual(unit, 47070 + state.gate, time);
        state.gate = gate;
        state.charged = gate === 8;
        this.endVisual(unit, gate === 8 ? 47079 : 47080, time);
        this.visual(unit, 47070 + gate, time, Infinity);
        this.visual(unit, gate === 8 ? 47080 : 47079, time);
    },

    inMeleeRange: function(unit) {
        var battle = BattleManager.shared().battleModle;
        if (!battle) return false;
        var range = Config.skill[10070].getValByKey("target_point");
        var position = unit.getCurPosition().x;
        var enemies = unit.getAliveEnemy(battle, false, false);
        for (var i = 0; i < enemies.length; i++) {
            var enemy = enemies[i];
            if (!enemy.hasDissapear() && Math.abs(enemy.getCurPosition().x - position) <= range) return true;
        }
        return false;
    },

    scaleSpeed: function(unit, factor, divide) {
        var bonus = unit._lee && unit._lee.speedBonus || 0;
        var speed = unit.attackSpeed - bonus;
        return (divide ? speed / factor : speed * factor) + bonus;
    },

    clampCooldown: function(unit) {
        var state = unit._lee;
        if (state && state.skill.config.id == 40071) {
            unit.roundCoolDown = Math.max(300, unit.roundCoolDown);
        }
    },

    visual: function(unit, id, time, duration) {
        this.endVisual(unit, id, time);
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        unit._lee.visuals[id] = {skill: skill, end: time + (duration || skill.config.getValByKey("time"))};
        HakuTalentMechanics.event(BattleEvent.onBuffStart, time, unit, skill);
    },

    endVisual: function(unit, id, time) {
        var entry = unit._lee.visuals[id];
        if (!entry) return;
        delete unit._lee.visuals[id];
        HakuTalentMechanics.event(BattleEvent.onBuffEnd, time, unit, entry.skill);
    },

    clearVisuals: function(unit, time) {
        for (var id in unit._lee.visuals) this.endVisual(unit, id, time);
    },

    attack: function(unit) {
        var state = unit._lee;
        if (!state || state.skill.config.id != 40071) return unit.physicDmg;
        return unit.physicDmg * (1 + state.gate * HakuTalentMechanics.value(state.skill, "var_1"));
    },

    dodge: function(unit, time) {
        var state = unit._lee;
        if (!state || state.skill.config.id != 40072) return null;
        var chance = 0;
        if (!unit.hasBuffLimit()) {
            for (var i = 0; i < unit.actions.length; i++) {
                var effects = unit.actions[i].skill.effects;
                for (var j = 0; j < effects.length; j++) {
                    var dodge = effects[j];
                    if (dodge.isactive && dodge.buffStatus == SKILLEFFECT_SHANBI &&
                        (dodge.removePoint === 0 || time < dodge.removePoint)) chance += dodge.buffEffVal2;
                }
            }
            if (time < unit._zabuzaDodgeUntil) chance += unit._zabuzaDodge;
        }
        if (time < state.dodgeUntil) chance += 100 * HakuTalentMechanics.value(state.skill, "var_1");
        return chance > 0 && unit.getRdn(10000) < Math.round(Math.min(90, chance) * 100);
    },

    counter: function(generator, action, time, model) {
        var unit = action.target, attacker = action.actor, state = unit._lee;
        if (!state || state.skill.config.id != 40072 || unit.getHp() <= 0 || attacker.getHp() <= 0 ||
            unit.outbattle || attacker.outbattle || unit === attacker ||
            BattleAI.shared().isAgUnit(model, unit) == BattleAI.shared().isAgUnit(model, attacker)) return;
        // roundCoolDown counts down in the engine. Use the last full cycle length.
        var cycle = Math.max(300, 4000 - unit.attackSpeed * 150);
        if (state.lastCounter !== undefined && time - state.lastCounter < cycle) return;
        state.lastCounter = time;
        HakuTalentMechanics.queue(generator, unit, attacker, 47083, state.skill.getLevel(), time);
        var gained = unit.setPower(unit.getPower() + HakuTalentMechanics.value(state.skill, "var_3"));
        if (gained > 0) HakuTalentMechanics.event(BattleEvent.onPowerUp, time, unit, gained);
        this.visual(unit, 47082, time);
    },

    critical: function(action, damage, time) {
        var state = action.actor._lee, cast = action._leeCast;
        if (!state || !cast || damage <= 0 || cast.life !== state) return 0;
        if (!cast.bonus && state.charged) {
            state.charged = false;
            cast.bonus = HakuTalentMechanics.value(state.skill, "var_3");
            if (state.skill.getLevel() < 6) state.stunCast = cast;
        }
        return cast.bonus || 0;
    },

    finishHit: function(action, time) {
        var state = action.actor._lee, cast = action._leeCast;
        if (state && cast && state.stunCast === cast && time >= cast.lastHit) {
            state.stunFrom = time;
            state.stunCast = null;
        }
    }
};
/* End Rock Lee talents. */


/* Mu selectable talents. */
var MuTalents = {
    install: function() {
        if (this.installed) return;
        var proto = BattleUnit.prototype, rules = this;
        var process = proto.onProcess, alive = proto.getAliveEnemy, kill = proto.killHp;
        var targets = BattleAI.prototype.getTargets;
        BattleAI.prototype.getTargets = function(model, unit, skill) {
            var previous = rules.singleSelection;
            rules.singleSelection = rules.single(skill);
            try {
                return targets.apply(this, arguments);
            } finally {
                rules.singleSelection = previous;
            }
        };
        proto.getAliveEnemy = function() {
            var enemies = alive.apply(this, arguments);
            return rules.singleSelection ? rules.visibleEnemies(enemies, BattleManager.shared().battleTime()) : enemies;
        };
        proto.onProcess = function(manager, time, step) {
            if (this._muLinks) rules.resolveLinks(this, time);
            rules.expireVisuals(this, time);
            if (this.id > 0 && this.getHp() > 0 && !this.outbattle) {
                rules.update(this, time, manager.battleModle);
                var idea = this.idea;
                if (idea && idea.skill && idea.target &&
                    rules.preventTarget(this, idea.target, idea.skill, manager.battleModle, time)) this.removeIdea();
            }
            var result = process.call(this, manager, time, step);
            if (this._muLinks && this.getHp() <= 0) rules.resolveLinks(this, time);
            return result;
        };
        proto.killHp = function() {
            var result = kill.apply(this, arguments);
            if (this._muLinks && this.getHp() <= 0) rules.resolveLinks(this, BattleManager.shared().battleTime());
            return result;
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit.hero || unit.hero.config.id != 10600) return null;
        if (typeof FourHeroTalents !== "undefined") return FourHeroTalents.selected(unit, id);
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    level: function(skill) {
        return typeof FourHeroTalents === "undefined" ? skill.getLevel() - 1 : FourHeroTalents.level(skill);
    },

    value: function(skill, field) {
        return skill.config.getValByKey(field + "_base") + this.level(skill) * skill.config.getValByKey(field + "_inc");
    },

    plus: function(unit) {
        return unit.hero.quality && unit.hero.quality.quality >= 18;
    },

    single: function(skill) {
        var range = skill.config.getValByKey("arng");
        return range == 1 || range == 2 || range == 19 || range == 21;
    },

    hidden: function(unit, time) {
        return unit._muStealth && time < unit._muStealth.until;
    },

    visibleEnemies: function(enemies, time) {
        var visible = enemies.filter(function(enemy) { return !MuTalents.hidden(enemy, time); });
        return visible.length ? visible : enemies;
    },

    enemy: function(actor, target, model) {
        return target && target.id > 0 && target.getHp() > 0 && !target.outbattle &&
            BattleAI.shared().isAgUnit(model, actor) !== BattleAI.shared().isAgUnit(model, target);
    },

    preventTarget: function(actor, target, skill, model, time) {
        if (!this.hidden(target, time) || !this.single(skill) || !this.enemy(actor, target, model)) return false;
        var enemies = actor.getAliveEnemy(model, false, true);
        return enemies.some(function(unit) { return !MuTalents.hidden(unit, time); });
    },

    rememberTarget: function(actor, idea, model) {
        if (!actor._muStealth || !idea.target) return;
        var target = idea.target;
        if (target.id == -1) target = target.followUnit || target.target;
        if (this.enemy(actor, target, model)) actor._muStealth.lastTarget = target;
    },

    update: function(unit, time, model) {
        if (unit.hero.config.id != 10600) return;
        var state = unit._muStealth;
        if (state === undefined) {
            var talent = this.selected(unit, 40601);
            state = unit._muStealth = talent ? {talent: talent, until: -1, next: time, first: true} : null;
        }
        if (!state) return;
        if (state.until >= 0 && time >= state.until) {
            state.next = state.until + (this.level(state.talent) === 5 ? 12000 : 15000);
            state.until = -1;
            this.visual(unit, 47602, time);
            if (this.plus(unit)) this.cube(unit, state, time, model);
        }
        if (state.until < 0 && time >= state.next) {
            var duration = state.first ? state.talent.config.getValByKey("time") +
                this.level(state.talent) * state.talent.config.getValByKey("time_inc") : 2000;
            state.until = (state.first && time <= 32 ? 0 : state.next) + duration;
            state.first = false;
            this.visual(unit, 47601, time, state.until - time);
            this.visual(unit, 47602, time);
        }
    },

    cube: function(unit, state, time, model) {
        var target = unit.idea && unit.idea.target;
        if (target && target.id == -1) target = target.followUnit || target.target;
        if (!this.enemy(unit, target, model)) target = state.lastTarget;
        var skill = new Skill(Config.skill[47603]);
        skill.setLevel(state.talent.getLevel());
        if (!this.enemy(unit, target, model) || this.preventTarget(unit, target, skill, model, time)) {
            var previous = this.singleSelection;
            this.singleSelection = true;
            try { target = unit.nearlyEnemy(model, false, true); }
            finally { this.singleSelection = previous; }
        }
        if (!this.enemy(unit, target, model)) return;
        HakuTalentMechanics.queue(BattleActionGenerater.instance(), unit, target, 47603, state.talent.getLevel(), time);
        this.visual(target, 47603, time);
    },

    summoned: function(owner, unit, skill, time) {
        if (!owner.hero || owner.hero.config.id != 10600 || owner.getHp() <= 0 || unit.hero.config.id != 15301 ||
            !unit.calledUnit || (skill.config.id != 20603 && skill.config.id != 30603)) return;
        var talent = this.selected(owner, 40602);
        if (!talent) return;
        var link = {owner: owner, clone: unit, talent: talent, used: false};
        if (!owner._muLinks) owner._muLinks = [];
        owner._muLinks.push(link);
        unit._muLinks = [link];
        if (!this.plus(owner)) return;
        var config = Config.skill[40604];
        var share = config.getValByKey("var_3_base") + this.level(talent) * config.getValByKey("var_3_inc");
        var senses = this.addCloneSkill(owner, unit, 20604, share);
        this.addCloneSkill(owner, unit, 20605, share);
        unit.addPassiveActionByList([senses]);
    },

    addCloneSkill: function(owner, clone, base, share) {
        var activeId = owner.hero.has_awake ? base + 10000 : base;
        var source = owner.hero.getSkills().filter(function(skill) {
            return skill && (skill.config.id == base || skill.config.id == base + 10000);
        })[0];
        var config = Config.skill[activeId];
        var inherited = new Skill(config);
        inherited.setLevel(Math.max(1, Math.min(config.getValByKey("max_level"),
            Math.floor((source ? source.getLevel() : 0) * share + 1e-9))));
        clone.hero.addSkill(inherited);
        return inherited;
    },

    resolveLinks: function(unit, time) {
        for (var i = 0; i < unit._muLinks.length; i++) {
            var link = unit._muLinks[i];
            if (link.used || (link.owner.getHp() > 0 && link.clone.getHp() > 0)) continue;
            link.used = true;
            var survivor = link.owner.getHp() > 0 ? link.owner : link.clone;
            if (survivor.getHp() <= 0 || survivor.outbattle) continue;
            var oldHp = survivor.getHp();
            var oldPower = survivor.getPower();
            survivor.healHp(this.value(link.talent, "var_1") * survivor.getMaxHp());
            survivor.setPower(oldPower + Math.round(this.value(link.talent, "var_2")));
            var healed = survivor.getHp() - oldHp, gained = survivor.getPower() - oldPower;
            if (healed > 0) this.event(BattleEvent.onHeal, time, survivor, -Math.floor(healed));
            if (gained > 0) this.event(BattleEvent.onPowerUp, time, survivor, gained);
            this.visual(survivor, 47604, time);
        }
    },

    visual: function(unit, id, time, duration) {
        var visuals = unit._muVisuals || (unit._muVisuals = {});
        if (visuals[id]) this.event(BattleEvent.onBuffEnd, time, unit, visuals[id].skill);
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        visuals[id] = {skill: skill, until: time + (duration || skill.config.getValByKey("time"))};
        this.event(BattleEvent.onBuffStart, time, unit, skill);
    },

    expireVisuals: function(unit, time) {
        var visuals = unit._muVisuals;
        if (!visuals) return;
        for (var id in visuals) {
            if (visuals[id].until > time) continue;
            this.event(BattleEvent.onBuffEnd, time, unit, visuals[id].skill);
            delete visuals[id];
        }
    },

    event: function(name, time, unit, value) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, value);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, value]);
    }
};
/* End Mu talents. */


/* Mei selectable talents. */
var MeiTalents = {
    install: function() {
        if (this.installed) return;
        var proto = BattleUnit.prototype, rules = this;
        var process = proto.onProcess, increase = proto.roundIncrease;
        var clone = BattleAction.prototype.clone;
        BattleAction.prototype.clone = function() {
            var copy = clone.apply(this, arguments);
            copy._meiCast = this._meiCast;
            copy._meiWallTime = this._meiWallTime;
            return copy;
        };
        proto.onProcess = function(manager, time, step) {
            var model = manager.battleModle;
            if (model._meiPools && model._meiPoolTime !== time) {
                model._meiPoolTime = time;
                rules.tickPools(model, time);
            }
            rules.updateUnit(this, model, time);
            var speedScale = 1 - (this._meiSlow || 0);
            if (speedScale === 1) return process.call(this, manager, time, step);
            this.moveSpeed *= speedScale;
            try {
                return process.call(this, manager, time, step);
            } finally {
                this.moveSpeed /= speedScale;
            }
        };
        proto.roundIncrease = function() {
            if (!this._meiSlow) return increase.call(this);
            var oldSpeed = this.attackSpeed;
            this.attackSpeed *= 1 - this._meiSlow;
            try {
                return increase.call(this);
            } finally {
                this.attackSpeed = oldSpeed;
            }
        };
        var targets = BattleAI.prototype.getTargets;
        BattleAI.prototype.getTargets = function(model, unit, skill) {
            if (rules.wallTalent(unit, skill)) return {t: unit, ta: rules.wallAllies(unit, model)}; /* GIAM-TOC */
            if (skill.config.id == 40942) {
                var sasuke = skill.config;
                return targets.call(this, model, unit, {config: {id: 40942, getValByKey: function(k) { return k == "arng" ? SKILLARNG_ALLENEMY : sasuke.getValByKey(k); }}, getLevel: function() { return skill.getLevel(); }});
            }
            return targets.apply(this, arguments);
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit.hero || unit.hero.config.id != 10450) return null;
        if (typeof FourHeroTalents !== "undefined") return FourHeroTalents.selected(unit, id);
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    level: function(skill) {
        return typeof FourHeroTalents === "undefined" ? skill.getLevel() - 1 : FourHeroTalents.level(skill);
    },

    value: function(skill, field) {
        return skill.config.getValByKey(field + "_base") + this.level(skill) * skill.config.getValByKey(field + "_inc");
    },

    direct: function(type) {
        return type == SKILLEFFECT_PHYSICDAMAGE || type == SKILLEFFECT_MAGICDAMAGE ||
            type == SKILLEFFECT_FIREDAMAGE || type == SKILLEFFECT_SHUANGSHIQUAN;
    },

    enemy: function(model, actor, target) {
        return BattleAI.shared().isAgUnit(model, actor) !== BattleAI.shared().isAgUnit(model, target);
    },

    afterHit: function(action, effect, type, oldHp, time, model) {
        var actor = action.actor, target = action.target;
        if (action._meiLava || oldHp <= 0 || target.id <= 0 || !this.direct(type) ||
            effect.immunityType || effect.physicDmg + effect.magicDmg <= 0) return;
        var talent = this.selected(actor, 40451);
        if (!talent || !this.enemy(model, actor, target)) return;
        var plus = actor.hero.quality && actor.hero.quality.quality >= 18;
        var id = action.skill.config.id;
        if (id !== 10450 && [20451, 30451, 20452, 30452, 20454, 20455].indexOf(id) < 0) return;
        if (id === 10450) {
            if (!plus) return;
            var basics = actor._meiBasicReady || (actor._meiBasicReady = {});
            if (time < (basics[target.id] || 0)) return;
            basics[target.id] = time + 2000;
        }
        if (action._meiCast) {
            if (action._meiCast.indexOf(target) >= 0) return;
            action._meiCast.push(target);
        }
        var pools = model._meiPools || (model._meiPools = []);
        var count = 0, oldest = -1;
        for (var i = 0; i < pools.length; i++) {
            if (pools[i].actor === actor) {
                if (oldest < 0) oldest = i;
                count++;
            }
        }
        if (count >= 4) this.removePool(pools, oldest, time);
        var point = target.getCurPosition(), high = this.level(talent) === 5;
        var pool = {id: (model._meiPoolId || 0) + 1, actor: actor, target: target,
            x: point.x, y: point.y, next: time + 1000, ends: time + (high ? 4000 : talent.config.getValByKey("time")),
            burstEnds: time + Config.skill[47452].getValByKey("time"),
            slow: high ? (plus ? 0.30 : 0.20) : (plus ? 0.10 : 0), ratio: this.value(talent, "var_1")};
        model._meiPoolId = pool.id;
        pools.push(pool);
        this.ground(BattleEvent.onBuffStart, pool, 47451, time);
        this.ground(BattleEvent.onBuffStart, pool, 47452, time);
    },

    removePool: function(pools, index, time) {
        var pool = pools.splice(index, 1)[0];
        this.ground(BattleEvent.onBuffEnd, pool, 47451, time);
        if (pool.burstEnds) this.ground(BattleEvent.onBuffEnd, pool, 47452, time);
    },

    inside: function(pool, unit) {
        return Math.abs(unit.getCurPosition().x - pool.x) <= 100;
    },

    tickPools: function(model, time) {
        var pools = model._meiPools;
        for (var i = 0; i < pools.length; i++) {
            var pool = pools[i];
            if (pool.burstEnds && time >= pool.burstEnds) {
                this.ground(BattleEvent.onBuffEnd, pool, 47452, time);
                pool.burstEnds = 0;
            }
            if (time >= pool.next && pool.next <= pool.ends) {
                var due = pool.next;
                pool.next += 1000;
                var enemies = BattleAI.shared().isAgUnit(model, pool.actor) ? model.defenceGroup : model.attackGroup;
                for (var j = 0; j < enemies.length; j++) {
                    var enemy = enemies[j];
                    if (enemy.getHp() <= 0 || enemy.outbattle || !this.inside(pool, enemy)) continue;
                    var gates = enemy._meiPoolGate || (enemy._meiPoolGate = {});
                    if (due < (gates[pool.actor.id] || 0)) continue;
                    gates[pool.actor.id] = due + 1000;
                    this.lavaHit(pool, enemy, time, model);
                }
            }
            if (time >= pool.ends) { this.removePool(pools, i, time); i--; }
        }
    },

    lavaHit: function(pool, target, time, model) {
        var action = new BattleAction(), generator = BattleActionGenerater.instance();
        action.actor = pool.actor;
        action.target = target;
        action.skill = new Skill(Config.skill[47451]);
        action.skill.setLevel(1);
        action._meiLava = pool.ratio * pool.actor.magicDmg;
        if (!(action._meiLava > 0)) return;
        action.skill.effects[0].isactive = true;
        action.skill.effects[0].startCountPoint = time;
        generator.countSkillEffectByAction(action, 1, model, time);
        this.event(BattleEvent.onHurt, time, target, action);
    },

    updateUnit: function(unit, model, time) {
        if (unit.id <= 0 || unit.getHp() <= 0 || unit.outbattle) return;
        if (!model._meiPools && !unit._meiSlow) return;
        var pools = model._meiPools || [], slow = 0;
        for (var i = 0; i < pools.length; i++) {
            var pool = pools[i];
            if (pool.slow > slow && this.enemy(model, pool.actor, unit) && this.inside(pool, unit)) slow = pool.slow;
        }
        var prior = unit._meiSlow || 0;
        if (prior === slow) return;
        if (unit.roundCoolDown > 0) {
            var oldInterval = Math.max(300, 4000 - unit.attackSpeed * (1 - prior) * 150);
            var newInterval = Math.max(300, 4000 - unit.attackSpeed * (1 - slow) * 150);
            unit.roundCoolDown = Math.ceil(unit.roundCoolDown * newInterval / oldInterval);
        }
        unit._meiSlow = slow;
    },

    wallTalent: function(unit, skill) {
        return skill.config.id == 20453 ? this.selected(unit, 40452) : null;
    },

    wallAllies: function(actor, model) {
        return actor.getFriends(model).filter(function(unit) {
            return unit !== actor && unit.getHp() > 0 && !unit.outbattle && !unit.calledUnit;
        }).sort(function(a, b) {
            return a.getHp() / a.getMaxHp() - b.getHp() / b.getMaxHp() || a.id - b.id;
        }).slice(0, 2);
    },

    prepareWall: function(actor, idea, model) {
        var talent = this.wallTalent(actor, idea.skill);
        if (!talent) return;
        idea.target = actor;
        idea.appendTargets = this.wallAllies(actor, model);
        idea._meiWallTime = talent.config.getValByKey("time") +
            this.level(talent) * talent.config.getValByKey("time_inc");
    },

    ground: function(name, pool, id, time) {
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        // Buff replay packets carry three statuses and three values. Reuse them as point metadata.
        skill.effects[0].buffStatus = pool.id;
        skill.effects[0].buffEffVal = pool.x;
        skill.effects[1].buffEffVal = pool.y;
        this.event(name, time, pool.target, skill);
    },

    event: function(name, time, unit, value) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, value);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, value]);
    }
};
/* End Mei talents. */


/* Begin bon tuong talents: Kakuzu 10330, Konan 10360, 6P Madara 10700, Tsunade tre 10790, Gengetsu 10530. */
var BonTuongTalents = {
    CONTROL: [5, 16, 23, 27, 35, 42, 65],
    ORB_FULL: 6, FRUIT_HITS: 10, MAX_FRUIT: 5, MAX_TAG: 5, MAX_HEART: 4,
    STEAM_MS: 4000, STEAM_STACK: 5, MIRAGE_MS: 4000, MAX_MIRAGE: 3,

    install: function() {
        if (this.installed) return;
        var rules = this, proto = BattleUnit.prototype;
        var process = proto.onProcess, reset = proto.resetToDefaultProperty;
        proto.onProcess = function(manager, time, step) {
            var model = manager.battleModle;
            if (model && model._b4At !== time) {
                model._b4At = time;
                rules.tickModel(model, time);
            }
            return process.call(this, manager, time, step);
        };
        proto.resetToDefaultProperty = function() {
            var result = reset.apply(this, arguments);
            if (this._b4Atk) this.magicDmg *= this._b4Atk;
            return result;
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit || !unit.hero || unit.calledUnit || !(unit.id > 0)) return null;
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },
    value: function(skill, field) {
        var level = Math.max(0, Math.min(5, skill.getLevel() - 1));
        return skill.config.getValByKey(field + "_base") + level * skill.config.getValByKey(field + "_inc");
    },
    plus: function(unit) {
        return !!(unit.hero.quality && unit.hero.quality.quality >= 18);
    },
    alive: function(unit) {
        return !!unit && unit.getHp() > 0 && !unit.outbattle;
    },
    isEnemy: function(a, b, model) {
        return a !== b && BattleAI.shared().isAgUnit(model, a) !== BattleAI.shared().isAgUnit(model, b);
    },
    enemies: function(actor, model) {
        return HiruzenTalents.livingEnemies(actor, model);
    },
    allies: function(actor, model) {
        var self = this;
        return (BattleAI.shared().isAgUnit(model, actor) ? model.attackGroup : model.defenceGroup).filter(function(u) {
            return self.alive(u) && !u.calledUnit && !u.hasDissapear();
        });
    },
    event: function(name, time, unit, value) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, value);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, value]);
    },
    later: function(model, at, run) {
        (model._b4Jobs || (model._b4Jobs = [])).push({at: at, run: run});
    },

    // Hinh anh: buff an, tu tat khi het gio. duration = Infinity la hieu ung lap.
    show: function(unit, id, time, duration) {
        this.hide(unit, id, time);
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        (unit._b4Fx || (unit._b4Fx = {}))[id] = {skill: skill, end: time + (duration || skill.config.getValByKey("time"))};
        this.event(BattleEvent.onBuffStart, time, unit, skill);
    },
    hide: function(unit, id, time) {
        var fx = unit._b4Fx && unit._b4Fx[id];
        if (!fx) return;
        delete unit._b4Fx[id];
        this.event(BattleEvent.onBuffEnd, time, unit, fx.skill);
    },
    // Hieu ung lap theo so tang: chi 1 trong cac id [base+1 .. base+max] duoc bat
    level: function(unit, base, count, time) {
        var key = "_b4Loop" + base, old = unit[key] || 0;
        if (old === count) return;
        if (old) this.hide(unit, base + old, time);
        unit[key] = count;
        if (count) this.show(unit, base + count, time, Infinity);
    },

    // Sat thuong phu: bo qua thu tru thang (18-19 nghin o doi manh se nuot het), van chiu giam % va mien nhiem;
    // khong chi mang, khong kich hoat talent khac
    strike: function(actor, target, id, damage, time, model) {
        if (!(damage > 0) || !this.alive(target)) return 0;
        var action = new BattleAction(), before = target.getHp();
        action.actor = actor;
        action.target = target;
        action.skill = new Skill(Config.skill[id]);
        action.skill.setLevel(1);
        action._clayBlast = {damage: damage + Math.max(target.magicDef, 0), chain: {remaining: 0}, noArmor: true};
        action._gaaraThornSeen = action._gaaraExecSeen = true;
        var effect = action.skill.effects[0];
        effect.isactive = true;
        effect.startCountPoint = time;
        BattleActionGenerater.instance().countSkillEffectByAction(action, 1, model, time);
        this.event(BattleEvent.onHurt, time, target, action);
        return Math.max(0, before - Math.max(0, target.getHp()));
    },
    queue: function(actor, target, id, level, time) {
        return HakuTalentMechanics.queue(BattleActionGenerater.instance(), actor, target, id, level, time);
    },
    // by = nguoi hoi mau, chi de ghi vao bang Du lieu
    heal: function(unit, amount, time, by) {
        if (!(amount > 0) || !this.alive(unit)) return;
        var run = function() { return unit.healHp(amount); };
        var healed = Math.floor((typeof BattleStats === "undefined" ? run() : BattleStats.from(by || unit, run)) || 0);
        if (healed > 0) this.event(BattleEvent.onHeal, time, unit, -healed);
    },

    tickModel: function(model, time) {
        var units = model.attackGroup.concat(model.defenceGroup), i, unit;
        if (!model._b4Dead) {
            model._b4Dead = {};
            for (i = 0; i < units.length; i++) this.start(units[i], model, time);
        }
        if (model._b4Kat) this.katsuyuTick(model, time);
        var jobs = model._b4Jobs;
        for (i = 0; jobs && i < jobs.length; i++) {
            if (time < jobs[i].at) continue;
            var job = jobs.splice(i--, 1)[0];
            job.run(time);
        }
        for (i = 0; i < units.length; i++) {
            unit = units[i];
            if (unit.getHp() <= 0 && !unit.calledUnit && !model._b4Dead[unit.id]) {
                model._b4Dead[unit.id] = true;
                this.died(unit, units, model, time);
            }
            this.tick(unit, model, time);
        }
    },
    start: function(unit, model, time) {
        var talent;
        if ((talent = this.selected(unit, 40331))) this.hearts(unit, talent, this.plus(unit) ? 2 : 1, time);
        if ((talent = this.selected(unit, 40362))) this.paperShield(unit, model, time);
        if (this.selected(unit, 40702)) unit._b4DrainAt = time + 1000;
        if ((talent = this.selected(unit, 40791)) && unit.hero.config.id == 10790) this.katsuyu(unit, talent, model, time);
        if (this.selected(unit, 40531)) unit._b4SteamAt = time + 2000;
        if (this.selected(unit, 40792) && unit.hero.config.id == 10790) unit._b4AcidAt = time + this.ACID_FIRST;
        if (this.selected(unit, 40532)) {
            this.mirage(unit, unit, time);
            unit._b4MirageAt = time + this.MIRAGE_MS;
        }
    },
    tick: function(unit, model, time) {
        var fx = unit._b4Fx, dead = unit.getHp() <= 0;
        if (fx) for (var id in fx) {
            if (time >= fx[id].end || (dead && fx[id].end === Infinity)) this.hide(unit, id, time);
        }
        if (dead) {
            if (unit._b4Mirage) this.dropMirage(unit, time);
            return;
        }
        if (unit._b4SteamAt && time >= unit._b4SteamAt) {
            unit._b4SteamAt = time + this.STEAM_MS;
            this.steam(unit, model, time);
        }
        if (unit._b4AcidAt && time >= unit._b4AcidAt) {
            unit._b4AcidAt = time + this.ACID_MS;
            this.acid(unit, model, time);
        }
        if (unit._b4MirageAt && time >= unit._b4MirageAt) {
            unit._b4MirageAt = time + this.MIRAGE_MS;
            this.giveMirage(unit, model, time);
        }
        if (unit._b4DrainAt) this.drain(unit, model, time);
        if (unit.hero.config.id == 10330 && !unit._b4Half && unit.getHp() < unit.getMaxHp() * 0.5) {
            var masks = this.selected(unit, 40332);
            if (masks && this.plus(unit) && !unit.hasDissapear()) {
                unit._b4Half = true;
                this.maskBurst(unit, masks, 0.5, false, time, model);
            }
        }
    },

    /* ---- Kakuzu ---- */
    hearts: function(unit, talent, count, time) {
        count = Math.min(this.MAX_HEART, count);
        var next = 1 + count * this.value(talent, "var_1"), old = unit._b4Atk || 1;
        unit._b4Hearts = count;
        unit._b4Atk = next;
        unit.magicDmg *= next / old;
        this.level(unit, 47330, count, time);
    },
    died: function(dead, units, model, time) {
        for (var i = 0; i < units.length; i++) {
            var unit = units[i], talent = this.selected(unit, 40331);
            if (!talent || !this.alive(unit) || !this.isEnemy(unit, dead, model)) continue;
            this.show(unit, 47335, time);
            this.hearts(unit, talent, unit._b4Hearts + 1, time);
            this.heal(unit, unit.getMaxHp() * this.value(talent, "var_2"), time);
        }
    },
    revived: function(unit, at) {
        var talent = this.selected(unit, 40332), model = BattleManager.shared().battleModle, self = this;
        if (talent) this.later(model, at + 100, function(time) {
            if (self.alive(unit)) self.maskBurst(unit, talent, 1, true, time, model);
        });
        if (unit._b4Hearts) {   // hieu ung lap bi xoa khi gia chet
            var count = unit._b4Hearts;
            this.later(model, at + 100, function(time) {
                unit._b4Loop47330 = 0;
                if (self.alive(unit)) self.level(unit, 47330, count, time);
            });
        }
    },
    maskBurst: function(unit, talent, factor, stun, time, model) {
        var self = this, damage = this.value(talent, "var_1") * factor;
        this.show(unit, 47336, time);
        this.later(model, time + 1100, function(now) {
            var targets = self.enemies(unit, model);
            for (var i = 0; i < targets.length; i++) {
                self.show(targets[i], 47337, now);
                self.strike(unit, targets[i], 47337, damage * unit.magicDmg, now, model);
                if (stun && self.alive(targets[i])) self.queue(unit, targets[i], 47338, talent.getLevel(), now);
            }
        });
    },

    /* ---- Konan ---- */
    tag: function(actor, target, time) {
        var tags = target._b4Tags;
        if (!tags || tags.actor !== actor) tags = target._b4Tags = {actor: actor, count: 0};
        if (tags.count >= this.MAX_TAG) return;
        tags.count++;
        this.level(target, 47360, tags.count, time);
    },
    detonate: function(actor, time, model) {
        var talent = this.selected(actor, 40361);
        if (!talent) return;
        var units = model.attackGroup.concat(model.defenceGroup);
        for (var i = 0; i < units.length; i++) {
            var tags = units[i]._b4Tags;
            if (!tags || tags.actor !== actor) continue;
            units[i]._b4Tags = null;
            this.level(units[i], 47360, 0, time);
            if (!this.alive(units[i]) || units[i].hasDissapear()) continue;
            this.show(units[i], 47366, time);
            this.strike(actor, units[i], 47366, tags.count * this.value(talent, "var_1") * actor.magicDmg, time, model);
        }
    },
    isPaperRain: function(id) {
        return id == 20362 || id == 30362 || id >= 20366 && id <= 20368;
    },
    isPaperShield: function(id) {
        return id == 47367;
    },
    guardianSkill: function(actor) {
        var skill = actor.findSkillByConfigId(20363) || actor.findSkillByConfigId(30363);
        return skill && skill.status == 0 ? skill : null;
    },
    paperShield: function(actor, model, time) {
        var team = this.allies(actor, model);
        for (var i = 0; i < team.length; i++) {
            if (team[i] !== actor || actor.killPoint == 0) this.queue(actor, team[i], 47367, 1, time);
        }
    },
    shieldBroken: function(attacker, target, effect, time) {
        var acts = target.actions, model = BattleManager.shared().battleModle;
        for (var i = 0; i < acts.length; i++) {
            var id = acts[i].skill.config.id;
            if (!this.isPaperShield(id) || acts[i].skill.effects.indexOf(effect) < 0) continue;
            var talent = this.selected(acts[i].actor, 40362);
            if (!talent) return;
            this.show(target, 47369, time);
            if (attacker && this.alive(attacker) && this.isEnemy(attacker, target, model)) {
                this.queue(acts[i].actor, attacker, 47368, talent.getLevel(), time);
            }
            return;
        }
    },
    konanDeath: function(unit, time, model) {
        var self = this;
        if (this.selected(unit, 40361)) this.later(model, time + 1600, function(now) { self.detonate(unit, now, model); });
        if (this.selected(unit, 40362) && this.plus(unit)) this.paperShield(unit, model, time);
    },

    /* ---- 6P Madara ---- */
    isSkillHit: function(action) {
        var id = action.skill.config.id;
        return id >= 20000 && (id < 47000 || id >= 48000) && !action._clayBlast && !action._meiLava;
    },
    guard: function(target, damage, action, time) {
        return this.mirageGuard(target, damage, action, time);
    },
    blockControl: function() { return false; },   // moc cu trong engine van goi ham nay
    // Moi lan dung chieu ban 2 vien vao dich it mau nhat; du 6 vien thi no trung toan bo dich
    launchOrbs: function(unit, talent, time, model) {
        var self = this, rate = this.value(talent, "var_1");
        unit._b4Shot = (unit._b4Shot || 0) + 2;
        var full = unit._b4Shot >= this.ORB_FULL;
        if (full) unit._b4Shot = 0;
        for (var i = 0; i < 2; i++) this.later(model, time + i * 180, function(now) {
            var target = self.weakest(self.enemies(unit, model));
            if (target) self.orbHit(unit, target, rate, now, model);
        });
        if (full) this.later(model, time + 1000, function(now) {
            self.enemies(unit, model).forEach(function(target) {
                self.orbHit(unit, target, self.value(talent, "var_2"), now, model);
                if (self.plus(unit)) self.queue(unit, target, 47707, 1, now + 300);
            });
        });
    },
    weakest: function(units) {
        var self = this;
        return units.filter(function(u) { return self.alive(u); }).sort(function(a, b) {
            return a.getHp() / a.getMaxHp() - b.getHp() / b.getMaxHp();
        })[0];
    },
    orbHit: function(unit, target, rate, time, model) {
        var self = this;
        if (!this.alive(target)) return;
        this.show(target, 47706, time);
        this.later(model, time + 300, function(now) {
            self.strike(unit, target, 47706, rate * unit.magicDmg, now, model);
        });
    },
    controlled: function(unit, time) {
        for (var i = 0; i < unit.actions.length; i++) {
            var effects = unit.actions[i].skill.effects;
            for (var j = 0; j < effects.length; j++) {
                var e = effects[j];
                if (e.isactive && e.doEffStarted && !e.immunityType && this.CONTROL.indexOf(e.buffStatus) >= 0 &&
                    e.removePoint > time && e.removePoint < _timemax_) return true;
            }
        }
        return false;
    },
    drain: function(unit, model, time) {
        var due = time >= unit._b4DrainAt, total = 0, power = 0, i;
        if (due) unit._b4DrainAt = time + 1000;
        var talent = this.selected(unit, 40702), targets = this.enemies(unit, model);
        for (i = 0; i < targets.length; i++) {
            var target = targets[i], held = this.controlled(target, time);
            if (held && !target._b4Root) { target._b4Root = true; this.show(target, 47708, time, Infinity); }
            if (!held && target._b4Root) { target._b4Root = false; this.hide(target, 47708, time); }
            if (!held || !due || unit.hasDissapear()) continue;
            total += this.strike(unit, target, 47708, this.value(talent, "var_1") * (time < (unit._b4Moon || 0) ? 2 : 1) * unit.magicDmg, time, model);
            unit._b4Sap = (unit._b4Sap || 0) + 1;
        }
        if (total > 0) {
            var friend = this.weakest(this.allies(unit, model));
            if (friend) {
                this.show(friend, 47709, time);
                this.heal(friend, total * this.value(talent, "var_2"), time, unit);
            }
        }
        // Hut du 10 lan ket 1 qua: +10% cong Chakra den het tran
        var fruit = Math.min(this.MAX_FRUIT, Math.floor((unit._b4Sap || 0) / this.FRUIT_HITS));
        if (fruit > (unit._b4Fruit || 0)) {
            var next = 1 + fruit * 0.1, old = unit._b4Atk || 1;
            unit._b4Fruit = fruit;
            unit._b4Atk = next;
            unit.magicDmg *= next / old;
        }
    },

    /* ---- Tsunade tre ---- */
    // Katsuyu Ho The: dau tran Katsuyu bao ca doi (ke ca thu trieu hoi) bang buff vo dich (hieu ung 13) cua game, nhu Shin Susenju Hashirama / Fujinheki Ashura
    KAT_SHOW_MS: 700,   // cho Katsuyu hien hinh xong moi bam con sen len tung nguoi (vo dich co tac dung ngay tu giay 0)
    side: function(unit, model) {
        return BattleAI.shared().isAgUnit(model, unit) ? "a" : "d";
    },
    katsuyu: function(unit, talent, model, time) {
        var kat = model._b4Kat || (model._b4Kat = {}), key = this.side(unit, model);
        var foes = key == "a" ? model.defenceGroup : model.attackGroup, pve = true; /* KATSUYU-PVE-PVP */
        var until = time + Math.round(1000 + Math.max(0, Math.min(5, talent.getLevel() - 1)) * (pve ? 800 : 100)), old = kat[key];
        if (old && old.until >= until) return;   // 2 Tsunade cung doi: lay thoi gian dai hon
        kat[key] = {actor: unit, talent: talent, start: time, until: until, at: time + this.KAT_SHOW_MS,
            buffed: {}, covered: {}, count: 0, healed: 0, done: false};
        this.show(unit, 47792, time);
    },
    katsuyuTick: function(model, time) {
        for (var key in model._b4Kat) {
            var k = model._b4Kat[key], team = key == "a" ? model.attackGroup : model.defenceGroup, i, u;
            if (k.done) continue;
            if (time >= k.until) {
                k.done = true;
                for (i = 0; i < team.length; i++) {
                    u = team[i];
                    if (!k.covered[u.id]) continue;
                    this.hide(u, 47791, time);
                    if (!this.alive(u)) continue;
                    this.show(u, 47793, time);
                    if (this.plus(k.actor)) {   // Vuot Qua +4: Katsuyu tan ra hoi mau
                        var before = u.getHp();
                        this.heal(u, u.getMaxHp() * this.value(k.talent, "var_2"), time, k.actor);
                        k.healed += Math.max(0, u.getHp() - before);
                    }
                }
                continue;
            }
            // Buff vo dich cua game (hieu ung 13, hinh 2037) cho moi nguoi con song ngay tu dau,
            // ke ca thu trieu hoi moi ra trong luc Katsuyu con (het cung luc voi Katsuyu)
            for (i = 0; i < team.length; i++) {
                u = team[i];
                if (k.buffed[u.id] || !(u.id > 0) || !this.alive(u)) continue;
                k.buffed[u.id] = true;
                this.queue(k.actor, u, 47799, k.talent.getLevel(), time);
            }
            for (i = 0; i < team.length; i++) if (k.buffed[team[i].id]) this.clampShield(k, team[i]);
            if (time < k.at) continue;
            // Con sen Katsuyu bam len tung nguoi sau khi Katsuyu lon tach ra
            for (i = 0; i < team.length; i++) {
                u = team[i];
                if (k.covered[u.id] || !k.buffed[u.id] || !this.alive(u) || u.hasDissapear()) continue;
                k.covered[u.id] = true;
                k.count++;
                this.show(u, 47791, time, k.until - time);
            }
        }
    },
    // Vo dich het cung luc voi Katsuyu (thu trieu hoi ra muon khong duoc giu lau hon)
    clampShield: function(k, unit) {
        for (var i = 0; i < unit.actions.length; i++) {
            if (unit.actions[i].skill.config.id != 47799) continue;
            var e = unit.actions[i].skill.effects[0];
            if (e.isactive && e.doEffStarted && e.removePoint != k.until) e.removePoint = k.until;
        }
    },
    // Talent 2 cu (Quai Luc) da thay bang Katsuyu Phun Axit ngay 25/12/2026; giu diem moc cho engine da cai
    prepare: function() {},
    // Katsuyu Phun Axit (40792): cu ACID_MS phun vao hang doc co nhieu dich nhat, giam thu Chakra (hieu ung 9)
    ACID_FIRST: 4000, ACID_MS: 8000, ACID_COL: 40,
    acid: function(unit, model, time) {
        var talent = this.selected(unit, 40792), self = this;
        if (!talent || unit.hasDissapear()) return;
        var x0 = unit.getCurPosition().x, foes = this.enemies(unit, model).filter(function(u) {
            return u.id > 0 && !u.hasDissapear();
        });
        if (!foes.length) return;
        foes.sort(function(a, b) { return Math.abs(a.getCurPosition().x - x0) - Math.abs(b.getCurPosition().x - x0); });
        var best = [], i, j;
        for (i = 0; i < foes.length; i++) {
            var x = foes[i].getCurPosition().x, col = [];
            for (j = 0; j < foes.length; j++) if (Math.abs(foes[j].getCurPosition().x - x) <= this.ACID_COL) col.push(foes[j]);
            if (col.length > best.length) best = col;
        }
        this.show(unit, 47792, time);
        this.later(model, time + 500, function(now) {
            if (!self.alive(unit)) return;
            best.forEach(function(u) {
                if (!self.alive(u)) return;
                self.show(u, 47788, now);
                self.queue(unit, u, 47787, talent.getLevel(), now);
            });
        });
    },
    // Mei Terumi (10450): Yokai no Jutsu (20452/30452, phun voi) dat Vuot Qua +2: dich trung bi giam 36% thu Chakra
    // trong luc bi an mon (7 / 10 giay, bang thoi gian giam thu vat ly cua chieu)
    acidPlus: function(actor, target, id, time) {
        if (actor.hero.config.id != 10450 || !actor.hero.quality || actor.hero.quality.quality < 16 || !this.alive(target)) return;
        var hid = id == 30452 ? 47786 : 47785, until = time + Config.skill[hid].getValByKey("time");
        // Khong cong don: dang dinh thi chi lam moi thoi gian
        for (var i = 0; i < target.actions.length; i++) {
            var a = target.actions[i], sid = a.skill.config.id, e = a.skill.effects[0];
            if ((sid == 47785 || sid == 47786) && e.isactive) {
                if (e.doEffStarted && e.removePoint < until) e.removePoint = until;
                return;
            }
        }
        this.queue(actor, target, hid, 1, time);
    },

    /* ---- Gengetsu ---- */
    // Phan than hoi nuoc: bam vao dich it mau nhat (theo %), phong len roi no; no xong tai sinh, lan sau manh hon
    steam: function(unit, model, time) {
        var talent = this.selected(unit, 40531), self = this;
        if (!talent || unit.hasDissapear()) return;
        var targets = this.enemies(unit, model);
        targets.sort(function(a, b) { return a.getHp() / a.getMaxHp() - b.getHp() / b.getMaxHp(); });
        targets = targets.slice(0, this.plus(unit) ? 2 : 1);
        if (!targets.length) return;
        var stack = unit._b4Steam || 0;
        unit._b4Steam = Math.min(this.STEAM_STACK, stack + 1);
        var power = this.value(talent, "var_1") * (1 + stack * this.value(talent, "var_2"));
        targets.forEach(function(target) {
            self.show(target, 47531, time);
            self.later(model, time + 900, function(now) {
                if (self.alive(target)) self.steamBlast(unit, target, power, now, model);
            });
        });
    },
    steamBlast: function(unit, target, power, time, model) {
        var x = target.getCurPosition().x, damage = power * unit.magicDmg;
        var near = this.enemies(unit, model).filter(function(u) { return u !== target; });
        near.sort(function(a, b) { return Math.abs(a.getCurPosition().x - x) - Math.abs(b.getCurPosition().x - x); });
        this.show(target, 47532, time);
        this.strike(unit, target, 47532, damage, time, model);
        for (var i = 0; i < near.length && i < 2; i++) {
            this.show(near[i], 47533, time);
            this.strike(unit, near[i], 47533, damage * 0.4, time, model);
        }
    },
    // Ao anh Than Lau: do 1 chieu cua dich
    mirage: function(actor, unit, time) {
        if (!this.alive(unit) || unit._b4Mirage) return;
        unit._b4Mirage = {actor: actor};
        this.show(unit, 47535, time, Infinity);
    },
    dropMirage: function(unit, time) {
        unit._b4Mirage = null;
        this.hide(unit, 47535, time);
    },
    giveMirage: function(actor, model, time) {
        var team = this.allies(actor, model), count = 0;
        for (var i = 0; i < team.length; i++) if (team[i]._b4Mirage) count++;
        if (count >= this.MAX_MIRAGE) return;
        team = team.filter(function(u) { return !u._b4Mirage; });
        team.sort(function(a, b) { return a.getHp() / a.getMaxHp() - b.getHp() / b.getMaxHp(); });
        if (team.length) this.mirage(actor, team[0], time);
    },
    mirageGuard: function(target, damage, action, time) {
        if (!(damage > 0) || !target.hero || !action.actor || !this.isSkillHit(action)) return damage;
        var model = BattleManager.shared().battleModle, last = target._b4Fog, held = target._b4Mirage, talent;
        if (!this.isEnemy(action.actor, target, model)) return damage;
        if (target._b4Safe > time) return 1;
        // Chieu nhieu nhip: ca chieu chi ton 1 ao anh
        var key = action.actor.id + ":" + action.skill.config.id;
        if (last && last.key === key && time <= last.until) damage = Math.max(1, damage * last.rate);
        else if (held && (talent = this.selected(held.actor, 40532))) {
            this.dropMirage(target, time);
            this.show(target, 47536, time);
            if (this.alive(action.actor)) this.queue(held.actor, action.actor, 47538, 1, time);
            this.later(model, time + 50, function(now) {
                this.heal(target, target.getMaxHp() * this.value(talent, "var_2"), now, held.actor);
            }.bind(this));
            target._b4Fog = {actor: held.actor, key: key, until: time + 3000, rate: 1 - this.value(talent, "var_1")};
            damage = Math.max(1, damage * target._b4Fog.rate);
        }
        // Vuot Qua +4: don ket lieu dau tien chi trung ao anh
        if (target.hero.config.id == 10530 && !target._b4Decoy && damage >= target.getHp() &&
            this.plus(target) && (talent = this.selected(target, 40532))) {
            target._b4Decoy = true;
            target._b4Safe = time + 1500;
            this.show(target, 47537, time);
            this.heal(target, target.getMaxHp() * 0.25, time);
            return 1;
        }
        return damage;
    },

    /* ---- Diem moc chung ---- */
    cast: function(actor, idea, time, model) {
        if (!actor.hero || !model || !idea.target) return;
        var id = idea.skill.config.id, self = this, talent;
        if (id == 20361 || id == 30361 || id == 20369 || id == 30369) {
            if (this.selected(actor, 40361)) this.later(model, time + (id % 10000 == 361 ? 2000 : 1500), function(now) {
                self.detonate(actor, now, model);
            });
        } else if (id >= 20701 && id <= 20705 || id >= 30701 && id <= 30705) {
            if ((talent = this.selected(actor, 40701))) this.later(model, time + 800, function(now) {
                if (self.alive(actor)) self.launchOrbs(actor, talent, now, model);
            });
            if (id % 10000 == 705 && this.plus(actor) && this.selected(actor, 40702)) actor._b4Moon = time + 5000;
        } else if (id == 20531 || id == 30531) {
            if (this.selected(actor, 40531)) this.later(model, time + 900, function(now) {
                if (self.alive(actor)) self.steam(actor, model, now);
            });
        } else if (id == 20532 || id == 30532) {
            if (this.selected(actor, 40532)) this.later(model, time + 1000, function(now) {
                if (!self.alive(actor)) return;
                self.allies(actor, model).forEach(function(u) { self.mirage(actor, u, now); });
            });
        } else if (id == 20793 || id == 30793) {
            actor._b4Infuin = time + (id == 30793 ? 6000 : 10000);
        }
    },
    // Khien Thien Su Giay = % khien Paper Guardian cua Konan, tinh toi thieu bang 10% HP toi da cua nguoi nhan
    effectValue: function(action, index, value) {
        // Axit Katsuyu: dong an kieu so (0), doi % thanh so luc dinh de luc het tra lai dung so da tru
        // (kieu % cua engine tra lai bang phep chia, lech khi trong luc do dinh them debuff khac)
        var aid = action.skill.config.id;
        if ((aid == 47785 || aid == 47786 || aid == 47787) && index == 1 && action.target)
            return value * Math.max(0, action.target.magicDef);
        var hp = action.target && action.target.getMaxHp ? action.target.getMaxHp() * 0.1 : 0;
        if (action.skill.config.id != 47367 || index != 1) return value;
        var talent = this.selected(action.actor, 40362), skill = this.guardianSkill(action.actor);
        if (!talent) return value;
        var cfg = skill ? skill.config : Config.skill[20363], level = skill ? skill.getLevel() : 1;
        var full = cfg.getValByKey("var_2_base") + (level - 1) * cfg.getValByKey("var_2_inc");
        return this.value(talent, "var_1") * Math.max(full, hp);
    },
    afterHit: function(action, effect, index, time, model) {
        var actor = action.actor, target = action.target;
        if (index != 1 || !actor || !actor.hero || !target || !(target.id > 0) || effect.immunityType || action._clayBlast ||
            !((effect.physicDmg || 0) + (effect.magicDmg || 0) > 0) || !this.isEnemy(actor, target, model)) return;
        var id = action.skill.config.id;
        if (actor.hero.config.id == 10360 && this.alive(target) && this.selected(actor, 40361)) {
            if (id == 10360) this.tag(actor, target, time);
            else if (this.plus(actor) && this.isPaperRain(id) &&
                time >= (target._b4RainAt || 0)) {
                target._b4RainAt = time + 1200;   // 1 la moi dich cho 1 lan dung chieu
                this.tag(actor, target, time);
            }
        }
        if (id == 20452 || id == 30452) this.acidPlus(actor, target, id, time);
    }
};
/* End bon tuong talents. */

/* Hiruzen selectable talents. */
var HiruzenTalents = {
    install: function() {
        if (this.installed) return;
        var rules = this, proto = BattleUnit.prototype;
        var process = proto.onProcess, reset = proto.resetToDefaultProperty, clone = proto.clone;
        proto.onProcess = function(manager, time, step) {
            var model = manager.battleModle;
            if (model && model._hiruzenAt !== time) {
                model._hiruzenAt = time;
                rules.tickModel(model, time);
            }
            if (this._hiruzenBurns) rules.tickBurns(this, time, model);
            if (this._hiruzenSpark && time >= this._hiruzenSpark) {
                this._hiruzenSpark = 0;
                rules.visual(BattleEvent.onBuffEnd, this, 47418, time);
            }
            return process.call(this, manager, time, step);
        };
        proto.resetToDefaultProperty = function() {
            var result = reset.apply(this, arguments);
            if (this._hiruzenDef) {
                this.physicDef *= this._hiruzenDef;
                this.magicDef *= this._hiruzenDef;
            }
            if (this._hiruzenAttack && this.getHp() > 0) {
                this.physicDmg *= this._hiruzenAttack;
                this.magicDmg *= this._hiruzenAttack;
            } else {
                this._hiruzenAttack = 1;
            }
            return result;
        };
        proto.clone = function() {
            var copy = clone.apply(this, arguments);
            if (this._hiruzenDef && copy.hero.config.id === this.hero.config.id) copy._hiruzenDef = this._hiruzenDef;
            return copy;
        };
        this.installed = true;
    },

    selected: function(unit, id) {
        if (!unit || !unit.hero || unit.hero.config.id != 10410) return null;
        if (typeof FourHeroTalents !== "undefined") return FourHeroTalents.selected(unit, id);
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            var skill = skills[i];
            if (skill && skill.config.id == id && skill.status == 0 && skill.getLevel() > 0) return skill;
        }
        return null;
    },

    level: function(skill) {
        return typeof FourHeroTalents === "undefined" ? skill.getLevel() - 1 : FourHeroTalents.level(skill);
    },

    value: function(skill, field) {
        return skill.config.getValByKey(field + "_base") + this.level(skill) * skill.config.getValByKey(field + "_inc");
    },

    shot: function(id) {
        return id >= 47411 && id <= 47415;
    },

    livingEnemies: function(actor, model) {
        var enemies = BattleAI.shared().isAgUnit(model, actor) ? model.defenceGroup : model.attackGroup;
        var available = enemies.filter(function(unit) {
            return unit.getHp() > 0 && !unit.outbattle && !unit.hasDissapear();
        });
        return typeof MuTalents === "undefined" ? available : MuTalents.visibleEnemies(available, BattleManager.shared().battleTime());
    },

    cast: function(actor, idea, time, model) {
        if (!idea.target || !actor.hero || actor.hero.config.id != 10410 || !model) return;
        var id = idea.skill.config.id;
        if ([20411, 30411, 20412, 30412, 20413, 20419].indexOf(id) < 0) return;
        var talent = this.selected(actor, 40411);
        if (!talent) return;
        var enemies = this.livingEnemies(actor, model);
        if (!enemies.length) return;
        var volley = (id == 20411 || id == 30411) && actor.hero.quality && actor.hero.quality.quality >= Hero.QUALITY_TRANSCEND_FOUR;
        var schedule = model._hiruzenShots || (model._hiruzenShots = []);
        if (volley) {
            for (var i = enemies.length - 1; i > 0; i--) {
                var j = actor.getRdn(i + 1), other = enemies[j];
                enemies[j] = enemies[i];
                enemies[i] = other;
            }
            for (var k = 0; k < 5; k++) {
                schedule.push({actor: actor, talent: talent, target: enemies[k % enemies.length], id: 47411 + k, at: time + k * 120});
            }
        } else {
            var count = this.level(talent) === 5 ? 2 : 1;
            for (var n = 0; n < count; n++) {
                var element = actor.getRdn(5);
                var target = enemies[actor.getRdn(enemies.length)];
                schedule.push({actor: actor, talent: talent, target: target, id: 47411 + element, at: time});
            }
        }
        this.fireDue(model, time);
    },

    fireDue: function(model, time) {
        var schedule = model._hiruzenShots;
        if (!schedule) return;
        for (var i = 0; i < schedule.length; i++) {
            var shot = schedule[i];
            if (time < shot.at) continue;
            schedule.splice(i--, 1);
            var target = shot.target;
            if (target.getHp() <= 0 || target.outbattle || target.hasDissapear()) {
                var alive = this.livingEnemies(shot.actor, model);
                if (!alive.length) continue;
                target = alive[shot.actor.getRdn(alive.length)];
            }
            var action = HakuTalentMechanics.queue(BattleActionGenerater.instance(), shot.actor, target,
                shot.id, shot.talent.getLevel(), time);
            if (action) this.event(BattleEvent.onCast, time, shot.actor, action);
        }
    },

    duration: function(skill, time) {
        return Math.round(time * (1 + this.level(skill) / 10));
    },

    flight: function(actor, target, info) {
        var from = actor.getCurPosition(), to = target.getCurPosition();
        var dir = to.x >= from.x ? 1 : -1;
        var dx = to.x - 40 * dir - (from.x + info.fly_posX * dir);
        var dy = to.y - (from.y + info.fly_posY);
        return Math.sqrt(dx * dx + dy * dy) * 1000 / info.fly_speed;
    },

    burn: function(action, effect, time) {
        if (action.skill.config.id !== 47411 || effect.immunityType || !(effect.magicDmg > 0) ||
            action.target.getHp() <= 0) return;
        var total = effect.magicDmg * action.skill.config.getValByKey("var_2_base");
        var duration = this.duration(action.skill, action.skill.config.getValByKey("time"));
        var burns = action.target._hiruzenBurns || (action.target._hiruzenBurns = []);
        burns.push({actor: action.actor, damage: total / 3, step: duration / 3, next: time + duration / 3, left: 3});
    },

    tickBurns: function(unit, time, model) {
        var burns = unit._hiruzenBurns;
        if (unit.getHp() <= 0) { unit._hiruzenBurns = null; return; }
        for (var i = 0; i < burns.length; i++) {
            var b = burns[i];
            if (time < b.next) continue;
            b.next += b.step;
            b.left--;
            if (!b.left) burns.splice(i--, 1);
            if (typeof OrochimaruTalents !== "undefined" && OrochimaruTalents.immune(unit, time)) continue;
            var generator = BattleActionGenerater.instance();
            var block = generator.magicBuffCounter(b.actor, unit, model, time, b.damage);
            var damage = block && block.v < 0 ? 0 : Math.max(0, b.damage - (block && block.v || 0));
            if (unit.allxishou) { unit.allxishou = false; damage = 0; }
            if (block && !(block.v < 0)) BattleStats.split(unit, b.damage - damage, block.a);
            if (!(damage > 0)) continue;
            var oldHp = unit.getHp();
            unit.killHp(damage);
            var dealt = oldHp - unit.getHp();
            if (dealt > 0) {
                b.actor.dmgTotal += dealt;
                this.event(BattleEvent.onHeal, time, unit, Math.floor(dealt));
            }
            if (unit.getHp() <= 0) {
                generator.undeadActive(unit, time);
                break;
            }
        }
        if (!burns.length) unit._hiruzenBurns = null;
    },

    tickModel: function(model, time) {
        this.fireDue(model, time);
        var sides = model._hiruzenSides;
        if (!sides) {
            sides = model._hiruzenSides = [];
            var groups = [model.attackGroup, model.defenceGroup];
            for (var side = 0; side < groups.length; side++) {
                var group = groups[side];
                for (var i = 0; i < group.length; i++) {
                    var skill = this.selected(group[i], 40412);
                    if (!skill) continue;
                    var state = {group: group, level: this.level(skill), leaves: Object.create(null)};
                    state.attack = state.level === 5 ? 0.20 : this.value(skill, "var_2");
                    sides.push(state);
                    this.opening(state, skill, time);
                    break;
                }
            }
        }
        for (var j = 0; j < sides.length; j++) this.tickSide(sides[j], time);
    },

    opening: function(side, talent, time) {
        var defense = new Skill(Config.skill[47416]);
        defense.setLevel(talent.getLevel());
        var factor = 1 + this.value(defense, "var_1");
        for (var i = 0; i < side.group.length; i++) {
            var unit = side.group[i];
            if (unit.getHp() <= 0 || unit.outbattle) continue;
            unit._hiruzenDef = factor;
            unit.physicDef *= unit._hiruzenDef;
            unit.magicDef *= unit._hiruzenDef;
            this.event(BattleEvent.onBuffStart, time, unit, defense);
            this.spark(unit, time);
        }
    },

    tickSide: function(side, time) {
        var group = side.group, deaths = 0;
        for (var i = 0; i < group.length; i++) {
            var unit = group[i], living = unit.getHp() > 0 && !unit.outbattle;
            if (unit.getHp() <= 0 && !unit.calledUnit && side.leaves[unit.id]) deaths++;
            side.leaves[unit.id] = living;
            var stacks = unit._hiruzenStacks;
            if (!stacks) continue;
            while (stacks.length && (!living || stacks[0] <= time)) stacks.shift();
            this.applyAttack(unit, side.attack, stacks.length, time);
        }
        if (!deaths) return;
        for (var j = 0; j < group.length; j++) {
            var target = group[j];
            if (target.getHp() <= 0 || target.outbattle) continue;
            var times = target._hiruzenStacks || (target._hiruzenStacks = []);
            var added = false;
            for (var k = 0; k < deaths && times.length < 3; k++) {
                times.push(time + Config.skill[47417].getValByKey("time"));
                added = true;
            }
            if (!added) continue;
            this.applyAttack(target, side.attack, times.length, time);
            this.spark(target, time);
        }
    },

    applyAttack: function(unit, bonus, stacks, time) {
        var old = unit._hiruzenAttack || 1, next = 1 + bonus * stacks;
        if (old !== next) {
            unit.physicDmg *= next / old;
            unit.magicDmg *= next / old;
            unit._hiruzenAttack = next;
        }
        if (stacks && !unit._hiruzenFlame) {
            unit._hiruzenFlame = true;
            this.visual(BattleEvent.onBuffStart, unit, 47417, time);
        } else if (!stacks && unit._hiruzenFlame) {
            unit._hiruzenFlame = false;
            this.visual(BattleEvent.onBuffEnd, unit, 47417, time);
        }
    },

    spark: function(unit, time) {
        if (unit._hiruzenSpark) this.visual(BattleEvent.onBuffEnd, unit, 47418, time);
        unit._hiruzenSpark = time + Config.skill[47418].getValByKey("time");
        this.visual(BattleEvent.onBuffStart, unit, 47418, time);
    },

    visual: function(name, unit, id, time) {
        var skill = new Skill(Config.skill[id]);
        skill.setLevel(1);
        this.event(name, time, unit, skill);
    },

    event: function(name, time, unit, value) {
        EventDispatcher.shared().dispatchEvent(name, time, unit, value);
        var manager = BattleManager.shared();
        if (manager.replaydata) manager.replaydata.pushAction(time, name, [time, unit, value]);
    }
};
/* End Hiruzen talents. */

/* Mechanics for the four pairs of selectable hero talents. */
var FourHeroTalents = {
    install: function() {
        if (this._installed) return;
        var proto = BattleUnit.prototype;
        var killHp = proto.killHp;
        var setPower = proto.setPower;
        var reset = proto.reset;
        proto.killHp = function(damage) {
            if (damage > 0) damage = FourHeroTalents.protectHp(this, damage, BattleManager.shared().battleTime(), false, FourHeroTalents._directHit);
            return killHp.call(this, damage);
        };
        proto.setPower = function(power) {
            if (power > this.getPower()) {
                var limits = this.hasPowerLimitBuff();
                if (limits) {
                    for (var i = 0; i < limits.length; i++) {
                        if (limits[i].isactive && limits[i]._painEnergySeal) return 0;
                    }
                }
            }
            return setPower.call(this, power);
        };
        proto.reset = function(clearActions) {
            if (clearActions) {
                this._samehadaStage = 0;
                this._samehadaHit = null;
                this._samehadaGuardUntil = 0;
                this._samehadaControlUntil = 0;
                this._painTalentReadyAt = 0;
            }
            this._zabuzaDodgeUntil = 0;
            this._snakeSageDamageUntil = 0;
            return reset.call(this, clearActions);
        };
        this._installed = true;
    },

    selected: function(unit, id) {
        if (!unit || !unit.hero) return null;
        var skills = unit.hero.getSkills();
        for (var i = 0; i < skills.length; i++) {
            if (skills[i] && skills[i].config.id == id && skills[i].status == 0 && skills[i].getLevel() > 0) return skills[i];
        }
        return null;
    },
    level: function(skill) {
        return Math.max(0, Math.min(5, skill.getLevel() - 1));
    },
    isControl: function(effect) {
        return effect == 5 || effect == 14 || effect == 16 || effect == 22 ||
            effect == 23 || effect == 27 || effect == 35 || effect == 42;
    },
    protectHp: function(unit, damage, time, execute, action) {
        if (!(damage > 0) || !this.selected(unit, 40291)) return damage;
        if (action && unit._samehadaHit == action && unit._samehadaHitTime === time) { BattleStats.saved(unit, unit, Math.min(damage, Math.max(0, unit.getHp()))); return 0; }
        var hp = unit.getHp();
        if (!(hp > 0)) return damage;
        if (!execute && time < unit._samehadaGuardUntil) { BattleStats.saved(unit, unit, damage * unit._samehadaReduction); damage *= 1 - unit._samehadaReduction; }
        var stages = [0.9, 0.6, 0.3];
        var stage = unit._samehadaStage || 0;
        while (stage < stages.length) {
            var floor = Math.floor(unit.getMaxHp() * stages[stage] * 100) / 100;
            if (hp < floor) { stage++; continue; }
            if (hp - damage > floor) break;
            unit._samehadaStage = stage + 1;
            unit._samehadaHit = action;
            unit._samehadaHitTime = time;
            var level = this.level(this.selected(unit, 40291));
            unit._samehadaGuardUntil = time + 3000;
            unit._samehadaControlUntil = time + 500 * (level + 1);
            unit._samehadaReduction = (20 + 5 * level) / 100;
            // A presentation-only code on the existing replay-compatible event.
            HakuTalentMechanics.event(BattleEvent.onImmunityEvent, time, unit, 70);
            var generator = BattleActionGenerater.instance();
            var actions = unit.actions.slice();
            for (var i = 0; i < actions.length; i++) {
                var action = actions[i];
                var effects = action.skill.effects;
                var clearedCharm = false;
                for (var j = 0; j < effects.length; j++) {
                    var effect = effects[j];
                    if (!effect.isactive || !effect.doEffStarted || !this.isControl(effect.buffStatus) ||
                        effect.removePoint >= _timemax_) continue;
                    effect.isactive = false;
                    generator.resumeBuff(unit, effect, time, action.skill);
                    effect.doEffStarted = false;
                    effect.removePoint = time;
                    if (effect.buffStatus == SKILLEFFECT_CHARM) clearedCharm = true;
                }
                if (clearedCharm) unit.removeIdea();
            }
            BattleStats.saved(unit, unit, Math.min(damage, hp) - Math.max(0, hp - floor));
            return Math.max(0, hp - floor);
        }
        unit._samehadaStage = stage;
        return damage;
    },
    gemRate: function(unit, family) {
        var tactics = unit.hero && unit.hero._tacticSkills || [];
        for (var i = 0; i < tactics.length; i++) {
            var id = Number(tactics[i].cfg && tactics[i].cfg.id);
            var level = id - family;
            if (level >= 1 && level <= 10) return level;
        }
        return 0;
    },
    directDamage: function(target, damage, action, timepoint) {
        var previous = this._directHit;
        this._directHit = action;
        try {
            var actor = action.actor;
            var rate = actor && actor !== target && !action.isCopyAction && damage > 0 ? this.gemRate(actor, 60500) : 0;
            var startingHp = rate ? target.getHp() : 0;
            var result = target.killHp(damage);
            if (rate && actor.getHp() > 0) {
                var amount = Math.floor(Math.max(0, startingHp - Math.max(0, target.getHp())) * rate * 0.006);
                if (amount > 0) {
                    var healed = Math.floor(actor.healHp(amount));
                    if (healed > 0) {
                        EventDispatcher.shared().dispatchEvent(BattleEvent.onHeal, timepoint, actor, -healed);
                        var manager = BattleManager.shared();
                        if (manager.replaydata) manager.replaydata.pushAction(timepoint, BattleEvent.onHeal, [timepoint, actor, -healed]);
                    }
                }
            }
            return result;
        } finally {
            this._directHit = previous;
        }
    },
    queueOrRefresh: function(generator, actor, target, id, talent, time, duration) {
        var actions = target.actions;
        for (var i = 0; i < actions.length; i++) {
            var action = actions[i];
            if (action.actor != actor || action.skill.config.id != id) continue;
            var active = false;
            for (var j = 0; j < action.skill.effects.length; j++) {
                var effect = action.skill.effects[j];
                if (!effect.isactive) continue;
                if (effect.doEffStarted && effect.removePoint > time) effect.removePoint = time + duration;
                if (!effect.doEffStarted || effect.removePoint > time) active = true;
            }
            if (active) return;
        }
        HakuTalentMechanics.queue(generator, actor, target, id, talent.getLevel(), time);
    },
    beforeCast: function(generator, actor, skill, time, manager) {
        var id = skill.config.id;
        var talent;
        /* RB Zabuza 40061 uses skill configuration */
        if ((id == 20801 || id == 30801) && (talent = this.selected(actor, 40802))) {
            // A queued native speed buff uses the engine's normal expiration.
            this.queueOrRefresh(generator, actor, actor, 40803, talent, time, 6000);
            actor._snakeSageDamageUntil = time + 6000;
            actor._snakeSageDamage = (20 + 6 * this.level(talent)) / 100;
        }
    },
    dodge: function(unit, nativeEffect, time) {
        var bonus = time < unit._zabuzaDodgeUntil && !unit.hasBuffLimit() ? unit._zabuzaDodge : 0;
        var gemBonus = this.gemRate(unit, 60400) * 40;
        if (gemBonus > 0) {
            var nativeChance = nativeEffect ? nativeEffect.buffEffVal2 + bonus + 1 : bonus;
            return unit.getRdn(10000) < Math.min(10000, Math.max(0, nativeChance * 100) + gemBonus);
        }
        if (nativeEffect) return unit.getRdn(100) <= Math.min(100, nativeEffect.buffEffVal2 + bonus);
        return bonus > 0 && unit.getRdn(100) < bonus;
    },
    waterBonus: function(action, effect, time, model) {
        if (effect.magicDmg <= 0 || action.isCopyAction || action.actor == action.target) return;
        var target = action.target;
        var actions = target.actions;
        for (var i = actions.length - 1; i >= 0; i--) {
            var prison = actions[i];
            var id = prison.skill.config.id;
            if (id != 20293 && id != 30293) continue;
            if (prison.actor == action.actor || BattleAI.shared().isAgUnit(model, prison.actor) != BattleAI.shared().isAgUnit(model, action.actor)) continue;
            var hold = prison.skill.effects[1];
            if (!hold.isactive || !hold.doEffStarted || hold.buffStatus != SKILLEFFECT_SHUILAO || time >= hold.removePoint || hold._waterBonusUsed) continue;
            var talent = this.selected(prison.actor, 40292);
            if (!talent) continue;
            hold._waterBonusUsed = true;
            var bonus = [0.8, 1.1, 1.4, 1.7, 2, 2.4][this.level(talent)];
            stat_add(effect, "magicDmg", effect.magicDmg * bonus);
            HakuTalentMechanics.event(BattleEvent.onImmunityEvent, time, target, 72);
            return;
        }
    },
    afterHit: function(generator, action, effect, index, time) {
        if (effect.immunityType || effect.physicDmg + effect.magicDmg <= 0 || action.target.getHp() <= 0) return;
        var id = action.skill.config.id;
        var actor = action.actor, target = action.target, talent;
        if ((id == 20062 || id == 30062) && index == 1 && (talent = this.selected(actor, 40062))) {
            this.queueOrRefresh(generator, actor, target, 40063, talent, time, 3000);
        }
        if (id != 10380 || index != 1 || time < actor._painTalentReadyAt) return;
        if ((talent = this.selected(actor, 40381))) {
            actor._painTalentReadyAt = time + 5000;
            HakuTalentMechanics.queue(generator, actor, target, 40383, talent.getLevel(), time);
        } else if ((talent = this.selected(actor, 40382)) && !target.hasPushImmune() &&
            !target.hasImmunity() && !target.hasMagicImmunity()) {
            var from = target.getCurPosition(), distance = actor.getCurPosition().x - from.x;
            var shift = Math.min(30, Math.abs(distance));
            if (shift <= 0) return;
            actor._painTalentReadyAt = time + 5000 - 400 * this.level(talent);
            var to = cc.p(from.x + (distance > 0 ? shift : -shift), from.y);
            HakuTalentMechanics.event(BattleEvent.onDrag, time, target, to);
            target.setCurPosition(to);
            HakuTalentMechanics.event(BattleEvent.onImmunityEvent, time, target, 73);
        }
    }
};

/* Begin battle stats. */
// Thong ke cho bang "Du lieu" sau tran. Chi GHI SO, khong duoc doi ket qua tran dau.
//   hp    : mau that su mat (khong tinh phan du khi bi ket lieu)
//   self  : sat thuong tu do bang giap, giam %, khien cua chinh minh
//   ally  : sat thuong do ho dong doi (khien / giap / giam % ma minh buff cho ho)
//   heal  : mau that su hoi duoc, tinh cho nguoi hoi
// Ne don va bat tu khong tinh la "nhan".
var BattleStats = {
    install: function() {
        if (this.installed) return;
        this.installed = true;
        var self = this, unit = BattleUnit.prototype, gen = BattleActionGenerater.prototype;
        var kill = unit.killHp, heal = unit.healHp, count = gen.countSkillEffectByAction;
        unit.killHp = function(damage) {
            var before = this.getHp(), result = kill.apply(this, arguments);
            if (damage > 0) self.lost(this, before - Math.max(0, this.getHp()));
            return result;
        };
        unit.healHp = function(amount) {
            var before = this.getHp(), result = heal.apply(this, arguments);
            if (this.getHp() > before) self.healed(this, self.healer(this, amount), this.getHp() - before);
            return result;
        };
        gen.countSkillEffectByAction = function(act) {
            var previous = self.act;
            self.act = act;
            try { return count.apply(this, arguments); } finally { self.act = previous; }
        };
        // Vao tran moi thi dem lai tu dau (tuong co the duoc dung lai)
        var manager = BattleManager.prototype, place = manager.placeUnit;
        if (place) manager.placeUnit = function() {
            var result = place.apply(this, arguments), model = this.battleModle;
            model.attackGroup.concat(model.defenceGroup).forEach(function(u) { u._stats = null; });
            return result;
        };
        if (typeof ReplayData !== "undefined") {
            var rec = ReplayData.prototype.recDmgTotal;
            ReplayData.prototype.recDmgTotal = function() {
                var result = rec.apply(this, arguments), rows = {};
                this.bm.attackGroupBackup.concat(this.bm.defenceGroupBackup).forEach(function(u) { rows[u.id] = self.row(u); });
                this.data.s = rows;
                return result;
            };
        }
    },
    of: function(unit) { return unit._stats || (unit._stats = {hp: 0, self: 0, ally: 0, heal: 0}); },
    row: function(unit) {
        var s = this.of(unit);
        return [Math.round(s.hp), Math.round(s.self), Math.round(s.ally), Math.round(s.heal)];
    },
    side: function(unit) {
        var m = BattleManager.shared().battleModle, has = function(g) { return !!g && g.indexOf(unit) >= 0; };
        if (!m || !unit) return 0;
        return has(m.attackGroup) || has(m.attackGroupBackup) ? 1 : has(m.defenceGroup) || has(m.defenceGroupBackup) ? 2 : 0;
    },
    friend: function(a, b) { return a === b || (!!a && this.side(a) > 0 && this.side(a) === this.side(b)); },
    // Goi fn voi nguoi hoi mau duoc chi ro (talent hoi mau cho dong doi)
    from: function(source, fn) {
        var previous = this.source;
        this.source = source;
        try { return fn(); } finally { this.source = previous; }
    },
    healer: function(unit, amount) {
        if (this.source) return this.source;
        var by = null;
        if (this.act) by = this.act.actor;
        else if (unit.hpresume < 0 && (amount === 0 - unit.hpresume || unit._oroCurse) && unit.hpresumefromAction) by = unit.hpresumefromAction.actor;
        return this.friend(by, unit) ? by : unit;
    },
    lost: function(unit, value) { if (value > 0) this.of(unit).hp += value; },
    healed: function(unit, by, value) { if (value > 0) this.of(by || unit).heal += value; },
    saved: function(target, by, value) {
        if (!(value > 0) || !isFinite(value)) return;
        if (by && by !== target && this.friend(by, target)) this.of(by).ally += value;
        else this.of(target).self += value;
    },
    // Chia phan da chan cho dung nguoi buff, theo ti le dong gop. shares = [[nguoi, so], ...]
    split: function(target, value, shares) {
        var total = 0, i;
        if (!(value > 0)) return;
        shares = (shares || []).filter(function(s) { return s[1] > 0; });
        for (i = 0; i < shares.length; i++) total += shares[i][1];
        if (!(total > 0)) return this.saved(target, target, value);
        for (i = 0; i < shares.length; i++) this.saved(target, shares[i][0], value * shares[i][1] / total);
    },
    // Giap (thu) cua muc tieu: phan do dong doi buff va phan con lai cua chinh minh
    armor: function(target, magic) {
        var def = Math.max(magic ? target.magicDef : target.physicDef, 0), status = magic ? 9 : 8, rest = def, shares = [];
        for (var i = 0; i < target.actions.length; i++) {
            var act = target.actions[i];
            if (!act.actor || act.actor === target) continue;
            for (var j = 0; j < act.skill.effects.length; j++) {
                var e = act.skill.effects[j];
                if (!e.isactive || !e.doEffStarted || e.buffStatus != status || !(e.buffEffVal > 0)) continue;
                var part = Math.min(rest, e.buffEffVal2 == 0 ? e.buffEffVal : def * e.buffEffVal / (1 + e.buffEffVal));
                rest -= part;
                shares.push([act.actor, part]);
            }
        }
        shares.push([target, rest]);
        return shares;
    },
    // raw: truoc giap; base: sau giap; before/after: truoc va sau khien + giam %
    blocked: function(act, target, magic, raw, base, before, after, shares) {
        after = target.allxishou ? 0 : Math.max(1, after);
        // Sat thuong phu cua talent cong bu san phan giap nen giap khong chan gi
        if (!(act._clayBlast && act._clayBlast.noArmor)) this.split(target, raw - Math.max(1, base), this.armor(target, magic));
        this.split(target, before - after, shares);
    },
    guard: function(target, before, after, time) {
        var fog = target._b4Fog;
        this.saved(target, fog && time <= fog.until ? fog.actor : target, before - after);
    }
};
/* End battle stats. */
}
/* End client talent battle engine. */

// Shinobi net zip - begin
// Giải nén gói tin lớn từ server (server chỉ nén khi client đã báo "ClientCaps zip1").
(function () {
    if (typeof Netty === "undefined" || !Netty.prototype || Netty.prototype.__shinobiZip) return;
    if (typeof pako === "undefined" || !pako || typeof pako.inflateRaw !== "function" || typeof Uint8Array === "undefined") return;
    var P = Netty.prototype;
    P.__shinobiZip = true;
    var ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var MAP = new Uint8Array(256);
    for (var i = 0; i < 64; i++) MAP[ABC.charCodeAt(i)] = i;
    function fromBase64(s, start) {
        var len = s.length, pad = 0;
        if (s.charCodeAt(len - 1) === 61) pad++;
        if (s.charCodeAt(len - 2) === 61) pad++;
        var n = ((len - start) * 3 >> 2) - pad, out = new Uint8Array(n), o = 0;
        for (var k = start; k < len; k += 4) {
            var v = (MAP[s.charCodeAt(k)] << 18) | (MAP[s.charCodeAt(k + 1)] << 12) |
                (MAP[s.charCodeAt(k + 2)] << 6) | MAP[s.charCodeAt(k + 3)];
            if (o < n) out[o++] = (v >> 16) & 255;
            if (o < n) out[o++] = (v >> 8) & 255;
            if (o < n) out[o++] = v & 255;
        }
        return out;
    }
    function push(text) {
        var n = Netty.shared();
        n._cachebuffs = [n._cachebuffs, text].join("");
        n.generateCommand();
    }
    var recv = P.nettyDidRecieveData;
    P.nettyDidRecieveData = function (event) {
        var data = event && event.data;
        if (typeof data === "string" && data.length > 4 && data.charCodeAt(0) === 126 && data.substring(0, 4) === "~Z1~") {
            var text;
            try {
                text = pako.inflateRaw(fromBase64(data, 4), { to: "string" });
            } catch (e) {
                cc.log("Không giải nén được gói tin từ server");
                if (typeof Loading !== "undefined" && Loading.remove) Loading.remove();
                Netty.shared().disconnect();
                return;
            }
            push(text);
            return;
        }
        // Gói lớn: bỏ cc.log in toàn bộ nội dung (rất chậm với replay vài MB).
        if (typeof data === "string" && data.length > 8192) {
            push(data);
            return;
        }
        return recv.apply(this, arguments);
    };
    var connected = P.nettyDidConnected;
    P.nettyDidConnected = function () {
        try {
            var s = Netty.shared()._socket;
            if (s && s.readyState === 1) s.send("{\"func_name\":\"ClientCaps\",\"params\":[\"zip1\"]}");
        } catch (e) { }
        return connected.apply(this, arguments);
    };
})();
// Shinobi net zip - end

// Shinobi UI v2 (Battle Pass + Raid Boss) - begin
(function () {
    var V2 = {
        plist: "res/ui_v2/ui_v2.plist",
        loaded: false,
        ensure: function () {
            if (this.loaded) return true;
            try { cc.spriteFrameCache.addSpriteFrames(this.plist); this.loaded = !!cc.spriteFrameCache.getSpriteFrame("v2_tile.png"); } catch (e) { this.loaded = false; }
            return this.loaded;
        },
        col: function (c) { return c && c.r !== undefined ? c : cc.color(c[0], c[1], c[2], c[3] === undefined ? 255 : c[3]); },
        spr: function (parent, res, x, y, w, h, stretch) {
            var n = null;
            try { n = cc.Sprite.create(res); } catch (e) { n = null; }
            if (!n) return null;
            n.setPosition(x, y);
            var s = n.getContentSize();
            if (w && h) {
                if (stretch) { n.setScaleX(w / s.width); n.setScaleY(h / s.height); }
                else n.setScale(Math.min(w / s.width, h / s.height));
            } else if (w) n.setScale(w / s.width);
            parent.addChild(n);
            return n;
        },
        s9: function (parent, frame, cap, x, y, w, h, opacity) {
            var n = null;
            try { n = cc.Scale9Sprite.createWithSpriteFrameName(frame, cap); } catch (e) { n = null; }
            if (!n) return null;
            n.setContentSize(cc.size(w, h));
            n.setAnchorPoint(0, 0);
            n.setPosition(x, y);
            if (opacity !== undefined) n.setOpacity(opacity);
            parent.addChild(n);
            return n;
        },
        // Dark rounded tile used for cards and rows.
        tile: function (parent, x, y, w, h, opacity) { return this.s9(parent, "v2_tile.png", cc.rect(24, 24, 149, 123), x, y, w, h, opacity); },
        panel: function (parent, x, y, w, h) { return this.s9(parent, "v2_war_floor.png", cc.rect(60, 60, 720, 450), x, y, w, h); },
        txt: function (parent, text, x, y, size, color, align, stroke, maxW) {
            var l = cc.LabelTTF.create(String(text), "Arial", size || 16);
            l.setColor(this.col(color || [255, 244, 220]));
            l.setAnchorPoint(align === "left" ? 0 : (align === "right" ? 1 : 0.5), 0.5);
            l.setPosition(x, y);
            if (stroke !== false && l.enableStroke) l.enableStroke(this.col(stroke || [38, 16, 8]), size >= 20 ? 3 : 2);
            if (maxW && l.getContentSize().width > maxW) l.setScale(maxW / l.getContentSize().width);
            parent.addChild(l);
            return l;
        },
        // Image button from the shared UI atlas. kind: yellow | blue | orange | small | arrow_left | arrow_right | close
        btn: function (parent, kind, label, x, y, w, h, fn, target, opts) {
            opts = opts || {};
            var map = {
                yellow: [UiRes.button_yellow_up, UiRes.button_yellow_down],
                blue: [UiRes.button_blue_up, UiRes.button_blue_down],
                orange: [UiRes.button_middle_up, UiRes.button_middle_down],
                small: [UiRes.button_small_up, UiRes.button_small_down],
                small_blue: [UiRes.button_small_blue_up, UiRes.button_small_blue_down],
                arrow_left: [UiRes.button_arrow_left, UiRes.button_arrow_left],
                arrow_right: [UiRes.button_arrow_right, UiRes.button_arrow_right],
                close: [UiRes.button_close_up, UiRes.button_close_down],
                plaque: ["#v2_plaque.png", "#v2_plaque_on.png"],
                plaque_on: ["#v2_plaque_on.png", "#v2_plaque_on.png"]
            };
            var r = map[kind] || map.orange;
            var item = new cc.MenuItemImage(r[0], r[1], function () { if (fn) fn.call(target); }, target);
            var s = item.getContentSize();
            if (w && h) { item.setScaleX(w / s.width); item.setScaleY(h / s.height); }
            else if (w) item.setScale(w / s.width);
            var menu = cc.Menu.create(item);
            menu.setPosition(x, y);
            parent.addChild(menu, opts.z || 0);
            var label_ = null;
            if (label) {
                var stroke = opts.stroke || (kind === "blue" || kind === "small_blue" ? [11, 80, 110] : [110, 50, 8]);
                label_ = this.txt(parent, label, x, y + (opts.dy || 0), opts.size || 18, opts.color || [255, 250, 232], null, stroke, (w || s.width) - 16);
                label_.setLocalZOrder((opts.z || 0) + 1);
            }
            if (opts.dim) item.setColor(cc.color(185, 160, 135));
            if (opts.disabled) {
                item.setEnabled(false);
                item.setColor(cc.color(120, 120, 120));
                if (label_) label_.setColor(cc.color(170, 170, 170));
            }
            return item;
        },
        bar: function (parent, x, y, w, h, ratio, from, to) {
            ratio = Math.max(0, Math.min(1, ratio || 0));
            var frame = this.s9(parent, "v2_plan_bg.png", cc.rect(18, 12, 178, 17), x - 4, y - 4, w + 8, h + 8);
            if (!frame) { var back = cc.LayerColor.create(cc.color(12, 6, 4, 235), w, h); back.setPosition(x, y); parent.addChild(back); }
            if (ratio > 0) {
                var fw = Math.max(h, w * ratio);
                var fill = cc.LayerGradient.create(this.col(from || [255, 214, 92]), this.col(to || [214, 104, 22]), cc.p(0, -1));
                fill.setContentSize(cc.size(fw, h)); fill.setPosition(x, y); parent.addChild(fill);
                var shine = cc.LayerColor.create(cc.color(255, 255, 255, 70), fw, Math.max(1, Math.floor(h / 3)));
                shine.setPosition(x, y + h - shine.getContentSize().height); parent.addChild(shine);
            }
            return frame;
        },
        dot: function (parent, x, y, r, fill, line) {
            var d = cc.DrawNode.create();
            d.drawDot(cc.p(0, 0), r, this.col(line || [60, 30, 12]));
            d.drawDot(cc.p(0, 0), r - 2, this.col(fill));
            d.setPosition(x, y);
            parent.addChild(d);
            return d;
        },
        glow: function (parent, x, y, w, h, color) {
            var d = cc.DrawNode.create(), c = color || [255, 205, 80];
            for (var i = 0; i < 4; i++) {
                var g = 10 - i * 2.5;
                d.drawPoly([cc.p(x - g, y - g), cc.p(x + w + g, y - g), cc.p(x + w + g, y + h + g), cc.p(x - g, y + h + g)], cc.color(c[0], c[1], c[2], 22 + i * 14), 0, cc.color(0, 0, 0, 0));
            }
            parent.addChild(d);
            try { d.runAction(cc.repeatForever(cc.sequence(cc.fadeTo(0.7, 110), cc.fadeTo(0.7, 255)))); } catch (e) {}
            return d;
        },
        badge: function (parent, x, y, n) {
            if (!n) return;
            this.dot(parent, x, y, 13, [214, 30, 24], [255, 236, 190]);
            this.txt(parent, n > 99 ? "99+" : n, x, y, 14, [255, 255, 255], null, [90, 0, 0]);
        },
        // Invisible tap area covering a rect (bottom-left x,y).
        hit: function (parent, x, y, w, h, fn, target) {
            var item = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, function () { fn.call(target); }, target);
            var s = item.getContentSize();
            item.setScaleX(w / s.width); item.setScaleY(h / s.height); item.setOpacity(0);
            var m = cc.Menu.create(item); m.setPosition(x + w / 2, y + h / 2); parent.addChild(m, 50);
            return item;
        },
        itemIcon: function (reward) {
            if (!reward) return null;
            if (reward.kind === "sp") return UiRes.icon_sp_big;
            try { var cfg = Config.item[reward.itemId]; if (cfg && cfg.icon_id) return "#item_" + cfg.icon_id + ".jpg"; } catch (e) {}
            return null;
        },
        fmt: function (n) { n = Math.floor(Number(n) || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
    };
    if (typeof window !== "undefined") window.ShinobiUIV2 = V2;
    else if (typeof globalThis !== "undefined") globalThis.ShinobiUIV2 = V2;

    // ============================== BATTLE PASS ==============================
    if (typeof BattlePassDevView !== "undefined") (function () {
        var view = BattlePassDevView.prototype;
        var W = 1136, H = 640;
        var GOLD = [255, 216, 96], CREAM = [255, 244, 222], MUTED = [214, 190, 160], CYAN = [150, 228, 250];

        view.claimable = function (d) {
            var n = 0, first = 0;
            for (var t = 1; t <= d.tiers.length; t++) {
                var lanes = d.premium ? ["free", "premium"] : ["free"];
                for (var k = 0; k < lanes.length; k++) {
                    if (t <= d.level && !this.isClaimed(d, t, lanes[k])) { n++; if (!first) first = t; }
                }
            }
            return {count: n, first: first};
        };
        view.isClaimed = function (d, tier, track) {
            for (var c = 0; c < d.claims.length; c++) if (d.claims[c].tier === tier && d.claims[c].track === track) return true;
            return false;
        };
        view.render = function () {
            if (this._root) this._root.removeFromParent(true);
            var hasArt = V2.ensure();
            var scale = Math.min((WINSIZE.width - 8) / W, (WINSIZE.height - 4) / H);
            var root = cc.Node.create();
            root.setContentSize(cc.size(W, H));
            root.setAnchorPoint(0.5, 0.5);
            root.setPosition(WINSIZE.width / 2, WINSIZE.height / 2);
            root.setScale(scale);
            this.addChild(root);
            this._root = root;

            var d = this._data;
            if (d && !this._pageAuto) {
                var cl = this.claimable(d);
                this._page = Math.max(0, Math.min(5, Math.floor(((cl.first || Math.min(30, d.level + 1)) - 1) / 5)));
                this._pageAuto = true;
            }

            // Season artwork inside the gate, toned down so text stays readable.
            var art = V2.spr(root, "res/battlepass_dev/background.png", 566, 318, 800, 460, true);
            if (art) art.setOpacity(255);
            var shade = cc.LayerGradient.create(cc.color(16, 5, 3, 225), cc.color(40, 10, 6, 120), cc.p(0, 1));
            shade.setContentSize(cc.size(796, 456)); shade.setPosition(168, 90); root.addChild(shade);
            if (hasArt) V2.spr(root, "#v2_torii.png", 568, 320, 1136, 640, true);

            // Title plaque and close
            V2.txt(root, "HÀNH TRÌNH NHẪN GIẢ", 568, 568, 26, [255, 226, 130], null, [70, 18, 6]);
            V2.btn(root, "close", null, 1052, 584, 58, 58, function () { this.removeFromParent(true); }, this);

            // Tabs
            var tabs = [["rewards", "PHẦN THƯỞNG"], ["missions", "NHIỆM VỤ NGÀY"]];
            for (var i = 0; i < tabs.length; i++) (function (key, title, idx, self) {
                var on = self._tab === key;
                V2.btn(root, on ? "yellow" : "small", title, 270 + idx * 168, 503, 160, 46, function () { if (self._tab !== key) { self._tab = key; self.render(); } }, self,
                    {size: 16, color: on ? [255, 250, 230] : [225, 205, 175], stroke: on ? [120, 56, 6] : [70, 30, 8], dim: !on});
            })(tabs[i][0], tabs[i][1], i, this);

            if (d && d.season) {
                var days = Math.max(0, Math.ceil((d.season.end - d.now) / 86400000));
                V2.txt(root, (d.season.subtitle || "") + " · " + (d.season.name || ""), 946, 512, 16, GOLD, "right");
                V2.txt(root, "Còn " + days + " ngày", 946, 491, 13, MUTED, "right");
            }

            this.renderSide(root, d);
            if (!d) {
                V2.txt(root, this._message || "Đang tải Battle Pass…", 675, 300, 20, MUTED);
                return;
            }
            if (this._tab === "missions") this.renderMissions(root, d); else this.renderRewards(root, d);

            if (this._pending || this._message) {
                V2.txt(root, this._pending ? "Đang xử lý…" : this._message, 568, 64, 15, [255, 214, 140]);
            }
        };

        // Left column: premium card, level and EXP.
        view.renderSide = function (root, d) {
            var cx = 280;
            V2.tile(root, 184, 96, 192, 380, 235);
            // Season artwork card
            var art = V2.spr(root, "res/battlepass_dev/season_fire_legacy.png", cx, 404, 176, 132);
            V2.spr(root, "#item_frame_5.png", cx, 404, 182, 138, true);
            V2.s9(root, "v2_text_di.png", cc.rect(20, 8, 120, 24), cx - 88, 336, 176, 26);
            if (d && d.premium) V2.txt(root, "CAO CẤP ĐÃ MỞ", cx, 349, 14, [150, 255, 170], null, [10, 50, 20]);
            else V2.txt(root, "CHƯA MỞ CAO CẤP", cx, 349, 13, [255, 206, 120], null, [60, 20, 4]);

            var level = d ? d.level : 0, per = d ? (d.season.xpPerLevel || 290) : 290, xp = d ? d.xp : 0;
            var max = d ? d.season.levels || 30 : 30, full = level >= max;
            // Level medal
            V2.dot(root, cx - 52, 278, 36, [70, 24, 10], [255, 206, 90]);
            V2.dot(root, cx - 52, 278, 30, [120, 38, 14], [180, 90, 30]);
            V2.txt(root, "CẤP", cx - 52, 298, 11, [255, 220, 150], null, [60, 16, 4]);
            V2.txt(root, level, cx - 52, 274, 32, [255, 232, 130], null, [80, 24, 4]);
            V2.txt(root, full ? "ĐÃ TỐI ĐA" : "Lên cấp " + (level + 1), cx - 8, 296, 13, CYAN, "left");
            V2.bar(root, cx - 8, 266, 90, 12, full ? 1 : (xp % per) / per);
            V2.txt(root, full ? "30 / 30 cấp" : (xp % per) + " / " + per + " EXP", cx - 8, 248, 12, MUTED, "left");

            var uses = d && d.entitlements ? d.entitlements.xp_uses : 0;
            V2.btn(root, "blue", "+500 EXP", cx, 190, 160, 46, function () { this.purchase("xp"); }, this, {size: 17, disabled: full});
            if (uses) V2.badge(root, cx + 74, 208, uses);
            if (d && d.premium) V2.txt(root, "Nhận đủ quà 2 hàng mỗi cấp", cx, 132, 13, [150, 240, 170]);
            else V2.btn(root, "yellow", "MỞ CAO CẤP", cx, 134, 160, 48, function () { this.purchase("premium"); }, this, {size: 17});
        };

        view.renderRewards = function (root, d) {
            var level = d.level, start = this._page * 5;
            var x0 = 466, step = 96, lineY = 452;
            // Lane labels
            V2.s9(root, "aboard_explain_small.png", cc.rect(12, 12, 26, 26), 392, 304, 60, 110);
            V2.txt(root, "MIỄN\nPHÍ", 422, 359, 14, CYAN, null, [8, 40, 60]);
            V2.s9(root, "v2_small_plaque.png", cc.rect(20, 14, 98, 15), 392, 166, 60, 110);
            V2.txt(root, "CAO\nCẤP", 422, 221, 14, GOLD, null, [70, 26, 4]);

            // Progress line across the page
            var line = cc.LayerColor.create(cc.color(30, 12, 8, 255), step * 5 - 20, 8);
            line.setPosition(x0 + 10, lineY - 4); root.addChild(line);
            var reached = Math.max(0, Math.min(5, level - start));
            if (reached > 0) {
                var fill = cc.LayerGradient.create(cc.color(255, 220, 100), cc.color(220, 120, 30), cc.p(0, -1));
                fill.setContentSize(cc.size(Math.min(step * 5 - 20, (reached - 0.5) * step), 6)); fill.setPosition(x0 + 10, lineY - 3); root.addChild(fill);
            }
            for (var i = 0; i < 5; i++) {
                var tier = start + i + 1, cx = x0 + step / 2 + i * step, ok = tier <= level, mile = tier % 10 === 0;
                V2.dot(root, cx, lineY, mile ? 17 : 15, ok ? [255, 206, 74] : [52, 34, 26], ok ? [120, 54, 8] : [120, 92, 62]);
                V2.txt(root, tier, cx, lineY, mile ? 15 : 14, ok ? [70, 26, 0] : [200, 176, 146], null, false);
                this.rewardSlot(root, d, tier, "free", cx, 372);
                this.rewardSlot(root, d, tier, "premium", cx, 236);
            }

            // Footer: pager + claim all
            V2.btn(root, "arrow_left", null, 486, 118, 44, 40, function () { if (this._page > 0) { this._page--; this.render(); } }, this, {disabled: this._page <= 0});
            for (var p = 0; p < 6; p++) V2.dot(root, 532 + p * 18, 118, p === this._page ? 6 : 4, p === this._page ? [255, 214, 90] : [110, 80, 60], [40, 16, 6]);
            V2.btn(root, "arrow_right", null, 662, 118, 44, 40, function () { if (this._page < 5) { this._page++; this.render(); } }, this, {disabled: this._page >= 5});
            var cl = this.claimable(d);
            V2.btn(root, "yellow", "NHẬN TẤT CẢ", 856, 118, 170, 50, function () { this.request("BattlePassClaim", [1, "all"]); }, this, {size: 18, disabled: !cl.count});
            V2.badge(root, 934, 138, cl.count);
        };

        view.rewardSlot = function (root, d, tier, track, cx, cy) {
            var premium = track === "premium", reward = d.tiers[tier - 1][track];
            var claimed = this.isClaimed(d, tier, track);
            var lockedPremium = premium && !d.premium;
            var ready = tier <= d.level && !lockedPremium && !claimed;
            var size = 78, x = cx - size / 2, y = cy - size / 2 + 8;
            if (ready) V2.glow(root, x, y, size, size, premium ? [255, 190, 60] : [120, 220, 255]);
            V2.tile(root, x, y, size, size, 255);
            var icon = V2.itemIcon(reward), sp = icon ? V2.spr(root, icon, cx, y + size / 2, size - 22, size - 22) : null;
            var frame = V2.spr(root, tier % 10 === 0 ? "#item_frame_6.png" : (premium ? "#item_frame_5.png" : "#item_frame_3.png"), cx, y + size / 2, size + 4, size + 4, true);
            if (reward && reward.amount > 1) V2.txt(root, "x" + V2.fmt(reward.amount), x + size - 6, y + 12, 14, [255, 255, 255], "right", [20, 10, 4]);
            var dim = claimed || (!ready && (lockedPremium || tier > d.level));
            if (dim) { if (sp) sp.setColor(cc.color(120, 110, 100)); if (frame) frame.setColor(cc.color(150, 140, 130)); }
            if (lockedPremium) V2.spr(root, "#v2_lock.png", x + size - 10, y + size - 10, 26, 26);
            var name = reward ? reward.name : "";
            if (claimed) {
                V2.spr(root, "#icon_tf_choosed.png", cx, y + size / 2 + 2, 44, 44);
                V2.txt(root, "Đã nhận", cx, y - 16, 13, [150, 230, 150]);
            } else if (ready) {
                V2.btn(root, "yellow", "NHẬN", cx, y - 18, 74, 30, function () { this.request("BattlePassClaim", [tier, track]); }, this, {size: 14});
            } else {
                V2.txt(root, name, cx, y - 16, 12, lockedPremium ? [220, 170, 90] : MUTED, null, null, 92);
            }
        };

        view.renderMissions = function (root, d) {
            var list = d.missions || [], total = 0, got = 0;
            for (var i = 0; i < list.length; i++) { total += list[i].xp; if (list[i].completed) got += list[i].xp; }
            V2.txt(root, "Hôm nay: " + got + " / " + total + " EXP", 398, 462, 16, GOLD, "left");
            V2.txt(root, "Làm mới lúc 00:00 mỗi ngày", 610, 462, 12, MUTED, "left");
            V2.btn(root, "small_blue", "LÀM MỚI", 892, 462, 104, 34, function () { this.request("BattlePassInfo", []); }, this, {size: 13});
            var sw = 556, sh = 340;
            var scroll = ccui.ScrollView.create();
            scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
            scroll.setTouchEnabled(true);
            scroll.setBounceEnabled(true);
            if (scroll.setClippingType && ccui.Layout && ccui.Layout.CLIPPING_SCISSOR) scroll.setClippingType(ccui.Layout.CLIPPING_SCISSOR);
            scroll.setClippingEnabled(true);
            scroll.setSize(cc.size(sw, sh));
            scroll.setPosition(392, 98);
            root.addChild(scroll);
            var rowH = 62, gap = 6, inner = Math.max(sh, list.length * (rowH + gap));
            scroll.setInnerContainerSize(cc.size(sw, inner));
            for (var j = 0; j < list.length; j++) {
                var m = list[j], y = inner - (j + 1) * (rowH + gap) + gap / 2;
                var row = V2.tile(scroll, 0, y, sw - 4, rowH, m.completed ? 255 : 235);
                if (m.completed && row) row.setColor(cc.color(190, 255, 200));
                V2.spr(scroll, "#icon_exp.png", 34, y + rowH / 2, 44, 30);
                V2.txt(scroll, m.name, 64, y + 42, 16, m.completed ? [255, 230, 120] : CREAM, "left", null, 230);
                V2.txt(scroll, m.description, 64, y + 19, 12, MUTED, "left", null, 230);
                V2.bar(scroll, 312, y + 24, 110, 12, m.target ? m.progress / m.target : 0, m.completed ? [150, 240, 140] : [120, 210, 255], m.completed ? [40, 150, 60] : [30, 110, 200]);
                V2.txt(scroll, m.progress + " / " + m.target, 367, y + 46, 12, m.completed ? [160, 240, 160] : CYAN);
                V2.txt(scroll, "+" + m.xp, 474, y + rowH / 2, 18, GOLD, "right");
                if (m.completed) V2.spr(scroll, "#icon_tf_choosed.png", 516, y + rowH / 2, 38, 38);
                else V2.txt(scroll, "EXP", 486, y + rowH / 2, 12, MUTED, "left");
            }
        };
    })();

    // ============================== RAID BOSS ==============================
    if (typeof RaidTeamView !== "undefined") (function () {
        var P = RaidTeamView.prototype;
        var GOLD = [255, 218, 120], CREAM = [244, 232, 206], MUTED = [200, 186, 160], PURPLE = [226, 168, 255], GREEN = [146, 232, 160], RED = [255, 150, 110];
        var DIFF = {5: [170, 230, 255], 1: [150, 235, 150], 2: [255, 226, 120], 3: [255, 160, 90], 4: [255, 96, 110]};

        // Fallbacks in case the packaged client predates these helpers.
        if (!P.image) P.image = function (parent, res, x, y, w, h) { return V2.spr(parent, res, x, y, w, h); };
        if (!P.bossChoices) P.bossChoices = function () { return this._data && this._data.bosses && this._data.bosses.length ? this._data.bosses : RaidTeam.bossCatalog; };
        if (!P.bossInfo) P.bossInfo = function (id) { var l = this.bossChoices(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return l[0]; };
        if (!P.heroName) P.heroName = function (id) { var h = Config.hero[id]; return h && h.name ? h.name : "Ninja " + id; };
        if (!P.portrait) P.portrait = function (parent, id, quality, x, y, size, dark) {
            if (!id) return; var h = Config.hero[id]; if (!h) return;
            var p = V2.spr(parent, "#head_" + h.icon + ".jpg", x, y, size, size); if (dark && p) p.setColor(cc.color(173, 100, 218));
            V2.spr(parent, "#head_quality_" + Math.max(1, Math.min(quality || 1, 25)) + ".png", x, y, size + 8, size + 8);
        };
        if (!P.roomReady) P.roomReady = function () { var r = this._data && this._data.room; return !!(r && (r.state === "waiting" || r.state === "replay")); };
        if (!P.openHeroPicker) P.openHeroPicker = function () {
            var heroes = gamePlayer.getHeros || [], r = this._data && this._data.room; if (!heroes.length || !r) return;
            var cur = 0; for (var i = 0; i < r.members.length; i++) if (r.members[i].playerId === gamePlayer.id) cur = r.members[i].heroId;
            var idx = 0; for (var j = 0; j < heroes.length; j++) if (heroes[j].id === cur) idx = j + 1;
            this.requestRaid("RaidSelect", [heroes[idx % heroes.length].id]);
        };
        if (!P.kickMember) P.kickMember = function (m) { var r = this._data.room; this.requestRaid("RaidLeave", [m.playerId, r.code, r.raidId]); };
        if (!P.nextRaid) P.nextRaid = function () { var r = this._data && this._data.room; if (r) this.requestRaid("RaidStart", ["reset", r.raidId]); };

        var baseExit = P.onExit;
        P.onExit = function () { this.clearModels && this.clearModels(); if (baseExit) return baseExit.apply(this, arguments); };

        P.txt = function (root, text, x, y, size, color) {
            var c = color && color.r !== undefined ? [color.r, color.g, color.b] : (color || CREAM);
            return V2.txt(root, text, x, y, size || 18, c);
        };
        P.rim = function () { return null; };
        P.stage = function (host) {
            V2.ensure();
            var root = new cc.Node();
            root.setContentSize(cc.size(1080, 610));
            root.setAnchorPoint(0.5, 0.5);
            root.setPosition(cc.winSize.width / 2, cc.winSize.height / 2);
            root.setScale(Math.min(cc.winSize.width / 1110, cc.winSize.height / 630));
            (host || this).addChild(root);
            var bg = V2.spr(root, "res/background/bg_1001.jpg", 540, 305, 1040, 570, true);
            var shade = cc.LayerGradient.create(cc.color(26, 8, 40, 240), cc.color(12, 6, 18, 225), cc.p(0, 1));
            shade.setContentSize(cc.size(1040, 572)); shade.setPosition(20, 18); root.addChild(shade);
            if (!V2.panel(root, 0, 0, 1080, 610)) {
                var fb = cc.LayerColor.create(cc.color(28, 18, 22, 255), 1080, 610); root.addChild(fb, -1);
            }
            return root;
        };
        // Compatible with the picker: returns a node whose origin is its bottom-left corner.
        P.panel = function (parent, x, y, w, h, color, active) {
            var n = new cc.Node();
            n.setContentSize(cc.size(w, h));
            n.setPosition(x, y);
            parent.addChild(n);
            var t = V2.tile(n, 0, 0, w, h, active ? 255 : 240);
            if (t && color && color.r !== undefined && (color.r > 45 || color.g > 45)) t.setColor(cc.color(Math.min(255, 150 + color.r * 2), Math.min(255, 150 + color.g * 2), Math.min(255, 150 + color.b * 2)));
            if (active) {
                var g = cc.DrawNode.create(), gc = [255, 196, 80];
                for (var gi = 0; gi < 3; gi++) { var e = 7 - gi * 2.5; g.drawPoly([cc.p(-e, -e), cc.p(w + e, -e), cc.p(w + e, h + e), cc.p(-e, h + e)], cc.color(gc[0], gc[1], gc[2], 26 + gi * 18), 0, cc.color(0, 0, 0, 0)); }
                n.addChild(g, -1);
                var fillIn = cc.LayerColor.create(cc.color(30, 20, 12, 255), w - 6, h - 6); fillIn.setPosition(3, 3); n.addChild(fillIn, -1);
                var b = cc.DrawNode.create();
                b.drawPoly([cc.p(1, 1), cc.p(w - 1, 1), cc.p(w - 1, h - 1), cc.p(1, h - 1)], cc.color(0, 0, 0, 0), 1.2, cc.color(40, 18, 6, 255));
                b.drawPoly([cc.p(3.5, 3.5), cc.p(w - 3.5, 3.5), cc.p(w - 3.5, h - 3.5), cc.p(3.5, h - 3.5)], cc.color(0, 0, 0, 0), 1.6, cc.color(255, 210, 110, 255));
                var k = Math.min(16, w / 5, h / 5);
                for (var ci = 0; ci < 4; ci++) {
                    var cx = ci % 2 ? w - 3.5 : 3.5, cy = ci < 2 ? 3.5 : h - 3.5, dx = ci % 2 ? -1 : 1, dy = ci < 2 ? 1 : -1;
                    b.drawPoly([cc.p(cx + dx * k, cy), cc.p(cx, cy), cc.p(cx, cy + dy * k)], cc.color(0, 0, 0, 0), 2.6, cc.color(255, 236, 160, 255), true);
                }
                n.addChild(b, 5);
            }
            return n;
        };
        P.action = function (parent, text, x, y, callback, enabled, w, h) {
            var kind = /BẮT ĐẦU|ĐÁNH TIẾP|TẠO PHÒNG|XÁC NHẬN|VÀO PHÒNG/.test(text) ? "yellow" : (/RỜI|HỦY|MỜI RA/.test(text) ? "small" : "orange");
            if (h && h < 32) kind = "small";
            return V2.btn(parent, kind, text, x, y, w || 180, h || 50, callback, this, {size: h && h < 32 ? 12 : 18, disabled: enabled === false});
        };
        P.chip = function (root, x, y, w, icon, text, color) {
            V2.s9(root, "v2_text_di.png", cc.rect(20, 8, 120, 24), x - w / 2, y - 17, w, 34);
            if (icon) V2.spr(root, icon, x - w / 2 + 22, y, 32, 32);
            V2.txt(root, text, x + (icon ? 14 : 0), y, 16, color || CREAM, null, null, w - 50);
        };
        P.header = function (root, d, r) {
            V2.spr(root, "#v2_war_title.png", 540, 578, 440, 84, true);
            V2.txt(root, "RAID BOSS · HỢP CHIẾN", 540, 584, 26, [255, 232, 160], null, [80, 10, 6]);
            V2.btn(root, "close", null, 1040, 572, 56, 56, function () { this.removeFromParent(true); }, this);
            var boss = this.bossInfo(r ? r.bossId : this._bossId);
            var reward = r && typeof r.rewardPreview === "number" ? r.rewardPreview : boss.reward;
            var rewardSource = r || (d && d.rules);
            var rid = Number(rewardSource && (rewardSource.rewardItemId || rewardSource.candyId) || 10210);
            this.chip(root, 170, 520, 230, V2.itemIcon({itemId: 10410}), "Chìa khóa sắt: " + (d ? d.keyCount : 0), d && d.keyCount ? CREAM : RED);
            this.chip(root, 910, 520, 260, V2.itemIcon({itemId: rid}), "Thắng: " + reward + " " + RaidTeam.rewardName(rewardSource) + " / người", GOLD);
            V2.txt(root, "2–5 người · mỗi người góp 1 ninja · 1 chìa/người/trận", 540, 524, 14, MUTED);
        };
        P.bossBadge = function (root, boss, x, y, size) {
            var sig = V2.spr(root, "#v2_sigil.png", x, y, size * 1.9, size * 1.9);
            if (sig) { sig.setOpacity(200); try { sig.runAction(cc.repeatForever(cc.rotateBy(16, 360))); } catch (e) {} }
            this.portrait(root, boss.heroId, 1, x - size * 0.32, y + 4, size, true);
            this.portrait(root, boss.tailId, 1, x + size * 0.42, y - size * 0.2, size * 0.66, true);
        };

        // Animated boss + tailed beast models (DragonBones), same files the battle uses.
        P.clearModels = function () {
            var list = this._models || [];
            for (var i = 0; i < list.length; i++) { try { juggler.remove(list[i]); } catch (e) {} }
            this._models = [];
        };
        P.model = function (parent, heroId, x, y, scale, flip, tint) {
            var h = Config.hero[heroId], icon = h && h.icon, self = this, root = this._root;
            if (!icon || typeof DragonBonesNode === "undefined") return false;
            var files = ["res/character/skeleton_" + icon + ".json", "res/character/texture_" + icon + ".json", "res/character/texture_" + icon + ".png"];
            var place = function () {
                if (self._root !== root || !parent.getParent || !root.getParent()) return;
                var n = null;
                try { n = DragonBonesNode.create("skeleton_" + icon, "texture_" + icon, "character_" + icon); } catch (e) { n = null; }
                if (!n) return;
                n.setPosition(x, y);
                n.setScaleX(scale * (flip ? -1 : 1)); n.setScaleY(scale);
                if (tint) n.setColor(cc.color(tint[0], tint[1], tint[2]));
                parent.addChild(n, 2);
                try { n.gotoAndPlay("wait"); juggler.add(n); (self._models = self._models || []).push(n); } catch (e) {}
            };
            try { cc.loader.load(files, place); } catch (e) { place(); }
            return true;
        };
        // Boss stage: rotating sigil, tailed beast behind, Kaguya in front. Falls back to the static card art.
        P.bossStage = function (root, boss, cx, feetY, artH) {
            var sig = V2.spr(root, "#v2_sigil.png", cx, feetY + 70, 220, 220);
            if (sig) { sig.setOpacity(140); try { sig.runAction(cc.repeatForever(cc.rotateBy(20, 360))); } catch (e) {} }
            var shadow = cc.DrawNode.create();
            shadow.drawDot(cc.p(0, 0), 60, cc.color(0, 0, 0, 120)); shadow.setScaleY(0.22); shadow.setPosition(cx, feetY + 2); root.addChild(shadow, 1);
            var ok = this.model(root, boss.tailId, cx + 30, feetY + 10, 0.36, false);
            if (ok) this.model(root, boss.heroId, cx - 52, feetY - 4, 0.72, false, [190, 140, 235]);
            else V2.spr(root, "#v2_boss_art.png", cx, feetY + artH / 2 - 20, artH * 0.6, artH);
        };

        P.renderRaid = function () {
            this.clearModels();
            if (this._root) this._root.removeFromParent(true);
            var root = this._root = this.stage();
            var d = this._data, r = d && d.room;
            this.header(root, d, r);
            if (!r) return this.renderLobby(root, d);
            return this.renderRoom(root, d, r);
        };

        P.renderLobby = function (root, d) {
            var bosses = this.bossChoices(), sel = this.bossInfo(this._bossId);
            // Left: boss art + difficulty list
            this.panel(root, 34, 104, 624, 384);
            V2.txt(root, "LẬP ĐỘI RAID", 346, 466, 21, GOLD);
            this.bossStage(root, sel, 132, 214, 260);
            V2.txt(root, "Kaguya Hắc Hóa", 140, 172, 18, PURPLE);
            V2.txt(root, sel.name + " · " + sel.lineup, 140, 150, 13, DIFF[sel.id] || MUTED, null, null, 190);
            var rowH = 56, top = 440;
            for (var i = 0; i < bosses.length; i++) (function (b, idx, self) {
                var y = top - (idx + 1) * (rowH + 4), on = b.id === sel.id, x = 246, w = 396;
                if (on) V2.glow(root, x + 2, y + 2, w - 4, rowH - 4, [200, 110, 255]);
                var row = self.panel(root, x, y, w, rowH, null, on);
                self.portrait(row, b.heroId, 1, 34, rowH / 2, 40, true);
                self.portrait(row, b.tailId, 1, 78, rowH / 2, 40, true);
                var c = DIFF[b.id] || CREAM;
                V2.txt(row, b.name, 112, rowH / 2 + 9, 19, c, "left");
                V2.txt(row, b.lineup, 112, rowH / 2 - 13, 12, MUTED, "left");
                V2.spr(row, V2.itemIcon({itemId: (d && d.rules && d.rules.candyId) || 10140}), w - 92, rowH / 2, 32, 32);
                V2.txt(row, "x" + b.reward, w - 70, rowH / 2, 18, GOLD, "left");
                V2.hit(root, x, y, w, rowH, function () { if (self._bossId !== b.id) { self._bossId = b.id; self.renderRaid(); } }, self);
            })(bosses[i], i, this);
            var canPlay = !this._pending && d && d.keyCount >= 1;
            this.action(root, "TẠO PHÒNG", 444, 70, function () { this.requestRaid("RaidCreate", [this._bossId]); }, canPlay, 220);

            // Right: join by code or from the open-room list
            this.panel(root, 676, 104, 370, 384);
            V2.txt(root, "VÀO PHÒNG", 700, 466, 21, GOLD, "left");
            V2.btn(root, "small_blue", "LÀM MỚI", 990, 466, 92, 32, function () { this.requestRooms(true); }, this, {size: 13});
            var edit = this._input = new cc.EditBox(cc.size(196, 46), new cc.Scale9Sprite(UiRes.button_blue_up));
            edit.setPosition(800, 418); edit.setFontSize(26); edit.setMaxLength(6); edit.setPlaceHolder("Mã phòng");
            if (edit.setInputMode && cc.EDITBOX_INPUT_MODE_NUMERIC !== undefined) edit.setInputMode(cc.EDITBOX_INPUT_MODE_NUMERIC);
            edit.setString(this._code);
            edit.setDelegate({editBoxTextChanged: function (box, text) { this._code = text; }.bind(this)});
            root.addChild(edit);
            this.action(root, "VÀO PHÒNG", 966, 418, function () { this._code = this._input.getString(); this.requestRaid("RaidJoin", [this._code]); }, canPlay, 128, 46);

            var rooms = this._rooms || [], per = 3, pages = Math.max(1, Math.ceil(rooms.length / per));
            this._roomPage = Math.min(this._roomPage || 0, pages - 1);
            V2.txt(root, "PHÒNG ĐANG MỞ" + (this._rooms ? " (" + rooms.length + ")" : ""), 861, 376, 16, [230, 200, 255]);
            if (!this._rooms) V2.txt(root, this._roomsMsg || "Đang tải danh sách phòng…", 861, 270, 15, MUTED, null, null, 330);
            else if (!rooms.length) {
                V2.txt(root, "Chưa có phòng nào đang mở", 861, 286, 16, MUTED);
                V2.txt(root, "Hãy tạo phòng rồi gửi mã cho bạn bè", 861, 260, 13, MUTED);
            }
            for (var ri = 0; ri < per; ri++) (function (rm, idx, self) {
                if (!rm) return;
                var y = 304 - idx * 60, x = 686, w = 350, h = 54;
                var row = self.panel(root, x, y, w, h);
                var b = self.bossInfo(rm.bossId);
                self.portrait(row, b.tailId, 1, 28, h / 2, 38, true);
                V2.txt(row, b.name, 56, h / 2 + 10, 16, DIFF[b.id] || CREAM, "left", null, 120);
                V2.txt(row, "Chủ: " + (rm.hostName || "?"), 56, h / 2 - 11, 12, MUTED, "left", null, 150);
                V2.txt(row, rm.count + "/" + (rm.max || 5), 222, h / 2, 17, rm.count >= 4 ? [255, 190, 110] : GREEN);
                self.action(root, "VÀO", x + w - 46, y + h / 2, function () { self._code = rm.code; self.requestRaid("RaidJoin", [rm.code]); }, canPlay, 76, 30);
            })(rooms[this._roomPage * per + ri], ri, this);
            if (pages > 1) {
                V2.btn(root, "arrow_left", null, 806, 132, 34, 30, function () { if (this._roomPage > 0) { this._roomPage--; this.renderRaid(); } }, this, {disabled: this._roomPage <= 0});
                V2.txt(root, (this._roomPage + 1) + " / " + pages, 861, 132, 14, CREAM);
                V2.btn(root, "arrow_right", null, 916, 132, 34, 30, function () { if (this._roomPage < pages - 1) { this._roomPage++; this.renderRaid(); } }, this, {disabled: this._roomPage >= pages - 1});
            }
            V2.txt(root, this._msg || "Thắng nhận thưởng theo độ khó · không giới hạn lượt", 861, 70, 14, this._msg ? [255, 190, 110] : MUTED, null, null, 340);
            if (!this._rooms && !this._roomsPending && !this._roomsTried) this.requestRooms(false);
        };

        // Open waiting rooms (server command RaidList). Kept apart from requestRaid so it never replaces room data.
        P.requestRooms = function (manual) {
            if (this._roomsPending) return;
            this._roomsPending = true; this._roomsTried = true; this._roomsAt = Date.now();
            var self = this, done = false;
            EventDispatcher.shared().addListener("RaidList", function (command, packet) {
                if (done) return; done = true;
                EventDispatcher.shared().removeListenerByDelgate(self, "RaidList");
                self._roomsPending = false;
                if (pkgReader.getPkgError(packet) || !packet || !packet.data) { self._roomsMsg = "Chưa tải được danh sách phòng. Nhập mã để vào."; self._rooms = null; }
                else { self._rooms = packet.data.rooms || []; self._roomsMsg = ""; }
                if (!(self._data && self._data.room)) self.renderRaid();
            }, this);
            Netty.shared().sendPackage("RaidList", []);
            this.scheduleOnce(function () {
                if (done) return; done = true;
                EventDispatcher.shared().removeListenerByDelgate(self, "RaidList");
                self._roomsPending = false; self._roomsMsg = "Chưa tải được danh sách phòng. Nhập mã để vào.";
                if (!(self._data && self._data.room)) self.renderRaid();
            }, 8);
            if (manual) { this._roomsMsg = ""; }
        };
        var basePoll = P.pollRaid;
        P.pollRaid = function () {
            if (basePoll) basePoll.apply(this, arguments);
            // Refresh the list quietly every ~10 s while in the lobby and not typing a code.
            var now = Date.now();
            if (!(this._data && this._data.room) && !this._code && !this._picker && (!this._roomsAt || now - this._roomsAt > 10000)) { this._roomsAt = now; if (this._roomsTried) this.requestRooms(false); }
        };

        P.renderRoom = function (root, d, r) {
            var boss = this.bossInfo(r.bossId), me = gamePlayer.id, mine = null, self = this;
            // Left: boss card with room code
            this.panel(root, 34, 114, 236, 374);
            this.bossStage(root, boss, 152, 252, 250);
            V2.txt(root, "Kaguya Hắc Hóa", 152, 204, 18, PURPLE);
            V2.txt(root, boss.name + " · " + boss.lineup, 152, 182, 13, DIFF[boss.id] || CREAM, null, null, 220);
            V2.spr(root, "#v2_small_plaque.png", 152, 142, 210, 58, true);
            V2.txt(root, "MÃ PHÒNG", 152, 160, 12, [255, 230, 180], null, [60, 24, 4]);
            V2.txt(root, r.code, 152, 136, 28, [255, 230, 120], null, [70, 24, 4]);

            // Right: team
            this.panel(root, 282, 114, 764, 374);
            V2.txt(root, "ĐỘI HÌNH", 302, 466, 20, GOLD, "left");
            V2.txt(root, r.members.length + " / 5 người", 410, 465, 14, r.members.length >= 2 ? GREEN : MUTED, "left");
            if (r.state === "waiting") V2.txt(root, "Gửi mã " + r.code + " cho bạn bè để mời vào đội", 1030, 465, 13, MUTED, "right");
            var maxDmg = 1, replay = r.state === "replay" && RaidTeam.seen[r.raidId];
            for (var k = 0; k < r.members.length; k++) maxDmg = Math.max(maxDmg, Number(r.members[k].damage) || 0);
            for (var i = 0; i < 5; i++) {
                var m = r.members[i], w = 142, h = 308, x = 296 + i * 149, y = 128;
                var own = m && m.playerId === me;
                var card = this.panel(root, x, y, w, h, null, own);
                V2.dot(card, 18, h - 18, 12, own ? [150, 90, 20] : [60, 34, 22], own ? [255, 214, 110] : [150, 110, 70]);
                V2.txt(card, i + 1, 18, h - 18, 13, [255, 240, 210], null, false);
                if (!m) {
                    card.setOpacity && card.setOpacity(150);
                    V2.spr(card, UiRes.kuang_ninja, w / 2, 176, 96, 96);
                    V2.txt(card, "+", w / 2, 178, 44, [140, 128, 112], null, false);
                    V2.txt(card, "Vị trí trống", w / 2, 104, 15, MUTED);
                    V2.txt(card, "Chờ đồng đội", w / 2, 82, 12, [150, 136, 118]);
                    continue;
                }
                if (own) mine = m;
                V2.spr(card, gamePlayer.getIcon(m.icon || 1010020), w / 2, h - 40, 42, 42);
                V2.spr(card, gamePlayer.getFrame(m.icon || 1010020), w / 2, h - 40, 48, 48);
                V2.txt(card, m.name, w / 2, h - 76, 15, own ? [255, 236, 150] : CREAM, null, null, w - 14);
                V2.txt(card, "Lv." + (m.level || 1), w / 2, h - 94, 12, [226, 190, 110]);
                if (m.playerId === r.hostId) {
                    V2.s9(card, "v2_text_di.png", cc.rect(20, 8, 120, 24), 12, h - 122, w - 24, 20);
                    V2.txt(card, "CHỦ PHÒNG", w / 2, h - 112, 11, [255, 220, 120], null, [60, 20, 4]);
                }
                if (m.heroId) {
                    this.portrait(card, m.heroId, m.heroQuality, w / 2, 132, 88);
                    V2.txt(card, this.heroName(m.heroId), w / 2, 76, 15, CREAM, null, null, w - 12);
                } else {
                    V2.spr(card, UiRes.kuang_ninja, w / 2, 132, 90, 90);
                    V2.txt(card, "?", w / 2, 134, 38, [232, 197, 133], null, false);
                    V2.txt(card, "Đang chọn ninja", w / 2, 76, 13, [232, 197, 133]);
                }
                if (replay) {
                    var dmg = Number(m.damage) || 0;
                    V2.bar(card, 14, 38, w - 28, 9, dmg / maxDmg, [255, 140, 120], [190, 30, 60]);
                    V2.txt(card, V2.fmt(dmg), w / 2, 22, 12, [255, 196, 170]);
                } else if (m.heroId) {
                    V2.txt(card, m.hasEntryKey ? "SẴN SÀNG" : "THIẾU CHÌA", w / 2, 36, 13, m.hasEntryKey ? GREEN : RED);
                }
                if (own && r.state === "waiting") V2.hit(root, x + 14, y + 60, w - 28, 140, this.openHeroPicker, this);
                if (d.roomActions === true && r.hostId === me && !own) (function (member, bx) {
                    var it = V2.btn(root, "close", null, bx + w - 16, y + h - 16, 28, 28, function () { self.kickMember(member); }, self, {disabled: !(self.roomReady() && !self._pending)});
                })(m, x);
            }

            if (r.state === "waiting") {
                this.action(root, mine && mine.heroId ? "ĐỔI NINJA" : "CHỌN NINJA", 540, 58, this.openHeroPicker, !this._pending, 210);
                var ready = r.members.length >= 2 && r.members.every(function (mm) { return !!mm.heroId && mm.hasEntryKey; });
                if (r.hostId === me) this.action(root, "BẮT ĐẦU", 890, 58, function () { this._msg = "Đang chốt đội hình…"; this.requestRaid("RaidStart", []); this.renderRaid(); }, ready && !this._pending, 220);
                else V2.txt(root, "Chờ chủ phòng bắt đầu", 890, 58, 16, MUTED);
                V2.txt(root, this._msg || (ready ? "Đội hình đã đủ điều kiện xuất trận" : "Cần ít nhất 2 người, mỗi người chọn ninja và có chìa khóa sắt"), 540, 98, 13, this._msg ? [255, 190, 110] : MUTED);
            } else {
                var line = r.state === "simulating" ? "Đang tính trận… cả đội vui lòng chờ" : (r.win ? "CHIẾN THẮNG · Mỗi người nhận " + r.reward + " " + RaidTeam.rewardName(r) : "Chưa hạ được boss · Không nhận thưởng");
                V2.txt(root, line, 540, 98, 16, r.state === "simulating" ? MUTED : (r.win ? [255, 226, 110] : RED));
                if (r.state === "replay" && d.roomActions === true) {
                    if (r.hostId === me) this.action(root, "ĐÁNH TIẾP", 890, 58, this.nextRaid, this.roomReady() && !this._pending, 220);
                    else V2.txt(root, "Chờ chủ phòng chuẩn bị lượt mới", 890, 58, 14, MUTED);
                }
            }
            this.action(root, "RỜI PHÒNG", 170, 58, function () { this.requestRaid("RaidLeave", []); }, r.state !== "simulating" && !this._pending, 180);
        };

        // Hero picker: ribbon title, same hero list behaviour as the packaged client.
        if (typeof RaidHeroPicker !== "undefined") {
            var HP = RaidHeroPicker.prototype, baseRender = HP.renderPicker;
            HP.renderPicker = function () {
                var o = this.owner;
                if (!o || !o.stage || !this.drawHeroes) return baseRender.apply(this, arguments);
                var root = this.root = o.stage(this);
                V2.spr(root, "#v2_war_title.png", 540, 578, 460, 84, true);
                V2.txt(root, "CHỌN NINJA THAM GIA RAID", 540, 584, 24, [255, 232, 160], null, [80, 10, 6]);
                V2.txt(root, "Chọn 1 ninja của bạn, bấm Xác nhận để góp vào đội", 540, 526, 14, MUTED);
                o.panel(root, 34, 136, 796, 368);
                o.panel(root, 846, 136, 200, 368);
                V2.txt(root, "LỌC THEO VỊ TRÍ", 946, 480, 15, GOLD);
                this.filterButtons = [];
                var labels = ["Tất cả", "Hàng trước", "Hàng giữa", "Hàng sau"], self = this;
                for (var i = 0; i < 4; i++) (function (index) {
                    self.filterButtons.push(V2.btn(root, index === (self.filter || 0) ? "yellow" : "small", labels[index], 946, 426 - index * 64, 170, 48, function () { self.filter = index; self.drawHeroes(); }, self, {size: 16}));
                })(i);
                this.scroll = ccui.ScrollView.create();
                this.scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
                this.scroll.setTouchEnabled(true);
                this.scroll.setSize(cc.size(736, 340));
                this.scroll.setPosition(64, 150);
                this.scroll.setClippingEnabled(true);
                root.addChild(this.scroll);
                o.panel(root, 34, 30, 1012, 92);
                this.preview = new cc.Node();
                root.addChild(this.preview);
                o.action(root, "HỦY", 726, 76, this.closePicker.bind(this), true, 150);
                o.action(root, "XÁC NHẬN", 916, 76, function () { if (!this.selected) { NumUnit.prompts("Hãy chọn 1 ninja"); return; } var id = this.selected, owner = this.owner; this.closePicker(); owner.requestRaid("RaidSelect", [id]); }.bind(this), true, 190);
                this.updatePreview();
                this.drawHeroes();
            };
            HP.updatePreview = function () {
                this.preview.removeAllChildren();
                var h = null, o = this.owner;
                for (var i = 0; i < gamePlayer.getHeros.length; i++) if (gamePlayer.getHeros[i].id === this.selected) h = gamePlayer.getHeros[i];
                if (h) o.portrait(this.preview, h.id, h.quality && h.quality.quality, 92, 76, 58);
                else V2.spr(this.preview, UiRes.kuang_ninja, 92, 76, 62, 62);
                V2.txt(this.preview, this.selected ? o.heroName(this.selected) : "Chưa chọn ninja", 140, 88, 20, this.selected ? [255, 226, 140] : MUTED, "left", null, 380);
                V2.txt(this.preview, "Chỉ dùng cho Raid, không đổi đội hình đi ải", 140, 60, 13, MUTED, "left");
            };
        }
    })();

    // ============================== LOBBY ICONS ==============================
    // One style for the activity row: silver ring, dark disc, art on top, orange label.
    (function () {
        if (typeof MainSceneLayer === "undefined") return;
        var ICON_PLIST = "res/ui_v2/icons_v2.plist";
        var SWAP = {"icon_pay.png": "v2i_topup.png", "icon_sign_in.png": "v2i_signin.png", "icon_activity.png": "v2i_events.png", "icon_libao.png": "v2i_gift.png", "itemZhuan.png": "v2i_medal.png"};
        function loadIcons() {
            try {
                if (!cc.spriteFrameCache.getSpriteFrame("v2i_raid.png")) cc.spriteFrameCache.addSpriteFrames(ICON_PLIST);
                return !!cc.spriteFrameCache.getSpriteFrame("v2i_raid.png");
            } catch (e) { return false; }
        }
        function overrideFrames() {
            if (!loadIcons()) return;
            for (var k in SWAP) {
                var f = cc.spriteFrameCache.getSpriteFrame(SWAP[k]);
                if (f) try { cc.spriteFrameCache.addSpriteFrame(f, k); } catch (e) {}
            }
        }
        function sprite(name, pressed) {
            var s = cc.Sprite.create("#" + name);
            if (pressed) s.setColor(cc.color(200, 200, 200));
            return s;
        }
        function glow(item) {
            try {
                var size = item.getContentSize();
                var effect = NumUnit.onEffectforever(item, size.width / 2, size.height / 2, "skeleton_main_recharge", "texture_main_recharge", "effect_main_recharge");
                if (effect) effect.setScale(0.95);
            } catch (e) {}
        }
        function unjuggle(node) {
            if (!node) return;
            try { juggler.remove(node); } catch (e) {}
            var kids = node.getChildren ? node.getChildren() : [];
            for (var i = 0; i < kids.length; i++) unjuggle(kids[i]);
        }
        function replace(host, key, frame, callback, target, withGlow) {
            var old = host[key];
            if (!old || old._v2icon) return;
            var item = new cc.MenuItemSprite(sprite(frame), sprite(frame, true), callback, target);
            item._v2icon = true;
            item.setPosition(old.getPosition());
            item.setScale(0.9);
            if (withGlow) glow(item);
            // The old badge carries a rotating DragonBones effect registered in the shared juggler.
            // Removing the node without unregistering leaves a dead object there, juggler.update throws
            // every frame and the whole lobby stops animating (snow, every glow).
            unjuggle(old);
            old.removeFromParent(true);
            host.addChild(item);
            host[key] = item;
        }
        function addGlow(item, scale) {
            if (!item || item._v2glow) return;
            item._v2glow = true;
            try {
                var size = item.getContentSize();
                var effect = NumUnit.onEffectforever(item, size.width / 2, size.height / 2, "skeleton_main_recharge", "texture_main_recharge", "effect_main_recharge", -1);
                if (effect) effect.setScale(scale || 1);
            } catch (e) {}
        }
        function near(a, b) { return a && b && Math.abs(a.x - b.x) < 3 && Math.abs(a.y - b.y) < 3; }
        // Every icon in the row gets the same rotating light (TOPUP/EVENTS already have one behind them).
        function glowShortcuts(layer) {
            var gift = layer.btn_gift, menu = gift && gift.getParent && gift.getParent();
            var kids = menu && menu.getChildren ? menu.getChildren() : [];
            for (var i = 0; i < kids.length; i++) {
                var it = kids[i];
                if (!it || it._v2glow || it === layer.btn_lvup) continue;
                var pos = {x: it.x, y: it.y};
                if (near(pos, layer._effect_recharge) || near(pos, layer._effect_activity)) { it._v2glow = true; continue; }
                addGlow(it, 1);
            }
        }
        function swapRow(layer) {
            if (!loadIcons()) return;
            var host = layer.zhuangPanMenu;
            if (host) {
                replace(host, "_battlePassBadge", "v2i_bp.png", function () {
                    if (typeof BattlePassDevView !== "undefined") cc.director.getRunningScene().addChild(new BattlePassDevView(), 9999);
                }, layer, true);
                replace(host, "_raidEventEntry", "v2i_raid.png", function () {
                    if (typeof RaidTeam !== "undefined") RaidTeam.open();
                }, layer, true);
            }
            var noel = layer._noelActivityMenu, kids = noel && noel.getChildren ? noel.getChildren() : [];
            for (var i = 0; i < kids.length; i++) {
                var it = kids[i];
                if (it._v2icon || !it.setNormalImage) continue;
                it.setNormalImage(sprite("v2i_noel.png"));
                it.setSelectedImage(sprite("v2i_noel.png", true));
                it.setScale(0.8);
                it._v2icon = true;
                addGlow(it, 1);
            }
            glowShortcuts(layer);
        }
        function needsSwap(layer) {
            var h = layer.zhuangPanMenu;
            return !!(h && ((h._battlePassBadge && !h._battlePassBadge._v2icon) || (h._raidEventEntry && !h._raidEventEntry._v2icon)));
        }
        var P = MainSceneLayer.prototype;
        var initPlayer = P.initPlayer;
        if (initPlayer) P.initPlayer = function () {
            try { overrideFrames(); } catch (e) {}
            var r = initPlayer.apply(this, arguments);
            try { swapRow(this); } catch (e) {}
            return r;
        };
        // updateZhuanPanPos runs every frame from update(): keep this path cheap.
        var upd = P.updateZhuanPanPos;
        P.updateZhuanPanPos = function () {
            var r = upd ? upd.apply(this, arguments) : undefined;
            try { if (needsSwap(this)) swapRow(this); } catch (e) {}
            return r;
        };
        var enter = P.onEnter;
        P.onEnter = function () {
            var r = enter ? enter.apply(this, arguments) : undefined;
            try { swapRow(this); } catch (e) {}
            return r;
        };
    })();
})();
// Shinobi UI v2 (Battle Pass + Raid Boss) - end

// Shinobi vi chung - begin
(function () {
    try {
    if (typeof ShopStone === "undefined" || typeof ShopStoneItemRender === "undefined") return;
    var GOLD = cc.color(255, 214, 92), MUTED = cc.color(214, 196, 160), RED = cc.color(255, 120, 100);
    function usd(c) { c = Number(c) || 0; return "$" + (c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function nonce() { var s = ""; for (var i = 0; i < 16; i++) s += "abcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(Math.random() * 36)); return s; }
    function label(parent, text, x, y, size, color, ax, maxW) {
        var l = cc.LabelTTF.create(String(text), "Arial", size || 20);
        if (maxW && l.getContentSize().width > maxW) l.setScale(maxW / l.getContentSize().width);
        l.setColor(color || cc.color(255, 244, 220));
        l.setAnchorPoint(ax === undefined ? 0.5 : ax, 0.5);
        l.setPosition(x, y);
        if (l.enableStroke) l.enableStroke(cc.color(38, 16, 8), size >= 20 ? 3 : 2);
        parent.addChild(l);
        return l;
    }
    var W = {
        state: null, views: [], buying: false,
        request: function (cmd, args, done) {
            EventDispatcher.shared().removeListenerByDelgate(W, cmd);
            EventDispatcher.shared().addListener(cmd, function (c, pkg) {
                EventDispatcher.shared().removeListenerByDelgate(W, cmd);
                var err = pkgReader.getPkgError(pkg);
                done(err ? null : pkg.data, err ? ((pkg && pkg.msg) || "Không thực hiện được.") : null);
            }, W);
            Netty.shared().sendPackage(cmd, args || []);
        },
        refresh: function () {
            W.request("WalletInfo", [], function (d) { if (d) { W.state = d; W.notify(); } });
        },
        notify: function () {
            for (var i = W.views.length - 1; i >= 0; i--) {
                var v = W.views[i];
                try { if (!v.getParent || !v.getParent()) { W.views.splice(i, 1); continue; } v._walletUpdate(); } catch (e) { W.views.splice(i, 1); }
            }
        },
        // Hộp xác nhận trước khi trừ ví.
        confirm: function (title, lines, okText, onOk) {
            var scene = cc.director.getRunningScene(); if (!scene) return;
            var layer = cc.LayerColor.create(cc.color(0, 0, 0, 170));
            cc.eventManager.addListener(cc.EventListener.create({ event: cc.EventListener.TOUCH_ONE_BY_ONE, swallowTouches: true, onTouchBegan: function () { return true; } }), layer);
            var V2 = typeof ShinobiUIV2 !== "undefined" ? ShinobiUIV2 : null;
            var w = 560, h = 300, x0 = WINSIZE.width / 2 - w / 2, y0 = WINSIZE.height / 2 - h / 2;
            if (!(V2 && V2.ensure() && V2.panel(layer, x0, y0, w, h))) { var bg = cc.LayerColor.create(cc.color(40, 22, 14, 245), w, h); bg.setPosition(x0, y0); layer.addChild(bg); }
            label(layer, title, WINSIZE.width / 2, y0 + h - 46, 24, GOLD);
            for (var i = 0; i < lines.length; i++) label(layer, lines[i].text, WINSIZE.width / 2, y0 + h - 100 - i * 34, lines[i].size || 20, lines[i].color);
            var close = function () { layer.removeFromParent(true); };
            var mk = function (text, x, up, down, fn) {
                var b = new cc.MenuItemImage(up, down, fn); var m = cc.Menu.create(b); m.setPosition(x, y0 + 52); layer.addChild(m);
                label(layer, text, x, y0 + 52, 22);
            };
            mk(okText || "MUA", WINSIZE.width / 2 + 110, UiRes.button_yellow_up, UiRes.button_yellow_down, function () { close(); onOk(); });
            mk("HỦY", WINSIZE.width / 2 - 110, UiRes.button_blue_up, UiRes.button_blue_down, close);
            scene.addChild(layer, 100000);
        },
        buy: function (goodsId, name, cents) {
            if (W.buying) return;
            var bal = W.state ? W.state.balance : 0;
            if (!W.state) { W.refresh(); NumUnit.prompts("Đang tải ví chung, thử lại sau giây lát."); return; }
            if (bal < cents) {
                W.confirm("VÍ CHUNG KHÔNG ĐỦ", [{ text: name, color: GOLD }, { text: "Giá " + usd(cents) + " · Ví còn " + usd(bal), color: RED }, { text: "Liên hệ admin để nạp thêm vào ví chung.", size: 17, color: MUTED }], "ĐÓNG", function () {});
                return;
            }
            W.confirm("XÁC NHẬN MUA", [{ text: name, color: GOLD }, { text: "Giá: " + usd(cents) }, { text: "Ví chung sau khi mua: " + usd(bal - cents), size: 18, color: MUTED }], "MUA", function () {
                W.buying = true;
                if (typeof Loading !== "undefined") Loading.add();
                W.request("WalletBuy", [goodsId, nonce()], function (d, err) {
                    W.buying = false;
                    if (typeof Loading !== "undefined") Loading.remove();
                    if (!d) { W.refresh(); return; } // game tự hiện thông báo lỗi của server
                    if (W.state) W.state.balance = d.balance;
                    NumUnit.prompts(d.state === "completed" ? "Mua thành công: " + d.name : "Đơn đang xử lý, đồ sẽ tự về.");
                    W.refresh();
                    try { EventDispatcher.shared().dispatchEvent(EventConst.rechargeSuccessUpdate); } catch (e) {}
                });
            });
        }
    };
    if (typeof window !== "undefined") window.GameWallet = W; else if (typeof globalThis !== "undefined") globalThis.GameWallet = W;

    var SP = ShopStone.prototype;
    var baseInitTab = SP.initTab;
    SP.initTab = function () {
        var keep = LANSTR.ShopStone_Git;
        LANSTR.ShopStone_Git = "MUA GÓI";
        try { return baseInitTab.apply(this, arguments); } finally { LANSTR.ShopStone_Git = keep; }
    };
    var baseInitLayer = SP.initLayer;
    SP.initLayer = function () {
        var r = baseInitLayer.apply(this, arguments);
        try {
            var bg = this._bg;
            this._walletText = label(this, "Ví chung: …", bg.x + bg.width / 2 - 20, bg.y + bg.height / 2 + 22, 22, GOLD, 1);
            this._walletText.setLocalZOrder(5);
            this._walletNote = label(this, "", bg.x + bg.width / 2 - 20, bg.y + bg.height / 2 - 4, 15, MUTED, 1);
            this._walletNote.setLocalZOrder(5);
            W.views.push(this);
            if (W.state) this._walletUpdate();
            W.refresh();
        } catch (e) {}
        return r;
    };
    SP._walletUpdate = function () {
        var s = W.state; if (!s || !this._walletText) return;
        this._walletText.setString("Ví chung: " + usd(s.balance));
        var note = s.pending && s.pending.length ? "Đơn đang xử lý: " + s.pending[0].name : "Mua gói trừ thẳng vào ví chung";
        this._walletNote.setString(note);
        if (this._walletShop && this._walletShop.isVisible()) this.renderWalletShop();
    };
    var baseSelect = SP.onTableSelect;
    SP.onTableSelect = function (btn) {
        if (btn.tag != 1) {
            if (this._walletShop) this._walletShop.setVisible(false);
            return baseSelect.apply(this, arguments);
        }
        if (this.rechargeLayer) this.rechargeLayer.setVisible(false);
        if (this.gitLayer) this.gitLayer.setVisible(false);
        if (!this._walletShop) {
            var layer = this._walletShop = cc.Layer.create();
            this.addChild(layer, 1);
            cc.eventManager.addListener(cc.EventListener.create({ event: cc.EventListener.TOUCH_ONE_BY_ONE, swallowTouches: true, onTouchBegan: function () { return layer.isVisible(); } }), layer);
        }
        this._walletShop.setVisible(true);
        this.renderWalletShop();
        if (this._sprite_select) this._sprite_select.setPositionX(btn.getPositionX());
        if (this._sprite_select_txt) this._sprite_select_txt.setString(this.tabName[btn.tag] === LANSTR.ShopStone_Git ? "MUA GÓI" : this.tabName[btn.tag]);
    };
    SP.renderWalletShop = function () {
        var layer = this._walletShop; if (!layer) return;
        layer.removeAllChildren();
        var bg = this._bg, list = (W.state && W.state.shop) || [];
        var left = bg.x - bg.width / 2 + 30, top = bg.y + bg.height / 2 - 40, w = bg.width - 60, h = bg.height - 80;
        if (!W.state) { label(layer, "Đang tải…", bg.x, bg.y, 22, MUTED); return; }
        if (!list.length) { label(layer, "Hiện chưa có gói nào được mở bán.", bg.x, bg.y, 22, MUTED); return; }
        var rowH = 104, gap = 10, cols = 2, cw = (w - gap) / cols;
        var rows = Math.ceil(list.length / cols), inner = Math.max(h, rows * (rowH + gap));
        var scroll = new ccui.ScrollView();
        scroll.setDirection(ccui.ScrollView.DIR_VERTICAL);
        scroll.setTouchEnabled(true);
        scroll.setBounceEnabled(true);
        scroll.setContentSize(cc.size(w, h));
        scroll.setInnerContainerSize(cc.size(w, inner));
        scroll.setPosition(left, top - h);
        layer.addChild(scroll);
        var self = this, V2 = typeof ShinobiUIV2 !== "undefined" ? ShinobiUIV2 : null;
        for (var i = 0; i < list.length; i++) (function (p, i) {
            var cx = (i % cols) * (cw + gap), cy = inner - Math.floor(i / cols) * (rowH + gap) - rowH;
            var cell = new cc.Node(); cell.setPosition(cx, cy); scroll.addChild(cell);
            if (!(V2 && V2.ensure() && V2.tile(cell, 0, 0, cw, rowH, 235))) { var b = cc.LayerColor.create(cc.color(30, 16, 10, 220), cw, rowH); cell.addChild(b); }
            var first = p.items && p.items[0], icon = null;
            try { var cfg = first && Config.item[first.itemId]; if (cfg && cfg.icon_id) icon = cc.Sprite.create("#item_" + cfg.icon_id + ".jpg"); } catch (e) { icon = null; }
            if (!icon && first && !first.itemId) { try { icon = cc.Sprite.create("#v2i_bp.png"); } catch (e) { icon = null; } }
            if (icon) { icon.setPosition(52, rowH / 2); icon.setScale(68 / Math.max(icon.width, icon.height)); cell.addChild(icon); }
            label(cell, p.name, 100, rowH - 26, 20, GOLD, 0, cw - 250);
            var desc = (p.items || []).map(function (it) { return it.name + " x" + it.amount; }).join(", ");
            label(cell, desc || p.category, 100, rowH / 2, 15, MUTED, 0, cw - 250);
            if (p.dailyLimit) label(cell, "Tối đa " + p.dailyLimit + " lần/ngày", 100, 20, 14, MUTED, 0);
            var btn = new cc.MenuItemImage(UiRes.button_small_up, UiRes.button_small_down, function () { W.buy(p.goodsId, p.name, p.cents); });
            var m = cc.Menu.create(btn); m.setPosition(cw - 72, rowH / 2 - 8); cell.addChild(m);
            label(cell, usd(p.cents), cw - 72, rowH / 2 - 8, 18);
        })(list[i], i);
    };
    // Tab Nạp: bấm gói KC / thẻ -> trừ ví chung thay cho cổng thanh toán cũ.
    var RP = ShopStoneItemRender.prototype, baseBuy = RP.onBuy;
    RP.onBuy = function () {
        var g = this._good;
        if (typeof ConfigGoods2 !== "undefined") {
            if (g.id == ConfigGoods2.Month_platina && gamePlayer.vip_lv < 3) { NumUnit.prompts(LANSTR.error_16010); return; }
            if (g.id == ConfigGoods2.ForeverCard && gamePlayer.is_card_forever == 1) { NumUnit.prompts(LANSTR.error_16009); return; }
        }
        var vn = typeof languagePack !== "undefined" && languagePack === "vn", name = g.name;
        try { var d = ShopBillingDisplay.describe(g, [], Config, vn); if (d && d.name) name = d.name; } catch (e) {}
        W.buy(g.id, name, Number(g.price) || 0);
    };
    } catch (e) { cc.log("[vi chung] " + e); }
})();
// Shinobi vi chung - end

/* KAWAKI-V7 BEGIN: khoi Dai Hac Thien roi khi Hac Tru Vu trung dich */
(function () {
    if (typeof FightDataManager === "undefined") return;
    var presenter = FightDataManager.prototype;
    var onHurt = presenter.onHurtHandler;
    if (typeof onHurt !== "function" || presenter.shinobiKawakiRain) return;
    presenter.shinobiKawakiRain = true;

    presenter.onHurtHandler = function (key, timepoint, unit, action) {
        var skill = action && action.skill;
        var id = skill && skill.config && Number(skill.config.id);
        if ((id === 29221 || id === 39221) /* KAWAKI-CU */ && unit && skill.effects && skill.effects.some(function (effect) {
            return effect && effect.magicDmg > 0;
        })) {
            var character = this.getCharacterById(unit.id);
            var parent = character && character.getParent();
            if (parent) {
                var at = character.getPosition();
                var block = new cc.DrawNode();
                var rim = cc.color(155, 51, 42, 255);
                block.drawPoly([cc.p(-15, -12), cc.p(11, -12), cc.p(11, 14), cc.p(-15, 14)],
                    cc.color(32, 20, 28, 255), 1, rim);
                block.drawPoly([cc.p(-15, 14), cc.p(-4, 22), cc.p(22, 22), cc.p(11, 14)],
                    cc.color(83, 40, 44, 255), 1, rim);
                block.drawPoly([cc.p(11, -12), cc.p(22, -4), cc.p(22, 22), cc.p(11, 14)],
                    cc.color(56, 29, 35, 255), 1, rim);
                block.setPosition(at.x, at.y + 105);
                parent.addChild(block, character.getLocalZOrder() + 1);
                block.runAction(cc.sequence(cc.moveTo(.12, cc.p(at.x, at.y + 13)),
                    cc.fadeOut(.16), cc.callFunc(function () { block.removeFromParent(); })));
            }
        }
        return onHurt.apply(this, arguments);
    };
}());
/* KAWAKI-V7 END */
/* BAR306 START */
function bindBaryonMenu306(button) {
    var last=null;
    function refresh(){
        if(Math.floor(gamePlayer.icon/100000)!==306){last=null;return;}
        var img=button.getNormalImage();
        if(img && img!==last){last=img;runBaryon306(img);
            placeBaryon306(img,button.width/2,button.height/2,1);}
    }
    refresh();button.schedule(refresh,0.15);
}
// Lòng khung nằm lệch tâm ô ảnh 2,5 px sang phải và 6,5 px xuống dưới; khung tĩnh còn để lại độ lệch riêng nên phải xóa trước.
function placeBaryon306(sprite,x,y,scale){
    cc.Sprite.prototype.setSpriteFrame.call(sprite,new cc.SpriteFrame(cc.textureCache.addImage('res/avatar_frames/animated-307.png'),cc.rect(1,1,216,249)));
    sprite.setAnchorPoint(0.5,0.5);sprite.setScale(scale);sprite.setPosition(x-2.5*scale,y+6.5*scale);
}
function runBaryon306(sprite) {
    if(!sprite||sprite._bar306)return;
    var tex=cc.textureCache.addImage('res/avatar_frames/animated-307.png');
    if(!tex)return;
    var i=0;
    sprite._bar306=tick;
    sprite.setTexture(tex);
    function tick(){
        if(sprite._bar306!==tick){sprite.unschedule(tick);return;}
        sprite.setTextureRect(cc.rect(1+218*(i%5),1+251*Math.floor(i/5),216,249));
        i=(i+1)%20;
    }
    tick();sprite.schedule(tick,1/12);
}
(function(){
    var init=NumUnit.initImage;
    NumUnit.initImage=function(x,y,key){
        var sprite=init.apply(this,arguments);
        if(sprite&&x===120&&arguments[3]&&y===arguments[3].height-70&&/^#item_/.test(key)){
            var frame=sprite.setSpriteFrame;
            sprite.setSpriteFrame=function(k){
                this._bar306=false;
                frame.call(this,k);
                this.scale=0.75;this.x=x;this.y=y;
                if(k==='item_306.png'){runBaryon306(this);placeBaryon306(this,x,y,0.75);}
            };
            if(key==='#item_306.png'){runBaryon306(sprite);sprite.scheduleOnce(function(){if(sprite._bar306)placeBaryon306(sprite,x,y,0.75);},0);}
        }else if(key==='#item_306.png')runBaryon306(sprite);
        return sprite;
    };
    var button=NumUnit.initButtonUI;
    NumUnit.initButtonUI=function(key){
        var b=button.apply(this,arguments);
        if(key==='#item_306.png'){
            var img=b.getVirtualRenderer && b.getVirtualRenderer();
            if(img && img.setTextureRect && img.setTexture)runBaryon306(img);
            else {
                var cache=cc.spriteFrameCache,tex=cc.textureCache.addImage('res/avatar_frames/animated-307.png'),i=0;
                function step(){
                    var name='qa_bar306_'+i+'.png';
                    if(!cache.getSpriteFrame(name))cache.addSpriteFrame(new cc.SpriteFrame(tex,cc.rect(1+218*(i%5),1+251*Math.floor(i/5),216,249)),name);
                    b.loadTextureNormal(name,ccui.Widget.PLIST_TEXTURE);
                    i=(i+1)%20;
                }
                step();b.schedule(step,1/12);
            }
        }
        return b;
    };
})();
function prepareHaku19190(){
    var cache=cc.spriteFrameCache,name='head_19190.jpg';
    if(!cache.getSpriteFrame(name)){
        var tex=cc.textureCache.addImage('res/avatar_frames/haku.png');
        if(!tex)return;
        var f=new cc.SpriteFrame(tex,cc.rect(0,0,128,128));
        cache.addSpriteFrame(f,name);
        cache.addSpriteFrame(f,'item_19190.jpg');
    }
    if(typeof Config==='undefined'||!Config.item)return;
    if(!Config.item[91990]){
        var item=new ConfigItem();
        item.id=91990;item.icon_id='19190';item.name='Avatar động Haku tháo mặt nạ';
        item.item_type=11;item.quality=2;item.sell_price=0;item.desc='Đổi bằng 3.600 Xu Cược. Chọn trong Đổi avatar.';
        Config.item[91990]=item;
    }
    if(Config.player_head&&!Config.player_head[19190])Config.player_head[19190]={icon_id:19190,hero_id:0,type1:0,type2:0,type3:1,item_id:91990,itme_id:91990,scale:1};
}
function animateHaku19190(img,lobby){
    var n=0,active=false;
    function tick(){
        if(lobby && gamePlayer.icon%100000!==19190){
            if(active){img.setSpriteFrame(gamePlayer.getIcon(null,true));img.scale=lobby===2?0.75:0.8;active=false;}
            return;
        }
        if(!active){img.setTexture(cc.textureCache.addImage('res/avatar_frames/haku.png'));active=true;}
        img.scale=lobby===true?0.7:0.64;
        img.setTextureRect(cc.rect((n%10)*128,Math.floor(n/10)*128,128,128));n=(n+1)%80;
    }
    tick();img.schedule(tick,0.05);
}
(function(){
    var send=Netty.prototype.sendPackage;
    Netty.prototype.sendPackage=function(){
        prepareHaku19190();
        return send.apply(this,arguments);
    };
    var init=NumUnit.initImage;
    NumUnit.initImage=function(x,y,key){
        var isHaku=key==='#head_19190.jpg'||key==='#item_19190.jpg';
        if(isHaku)prepareHaku19190();
        var img=init.apply(this,arguments);
        if(img&&x===120&&arguments[3]&&y===arguments[3].height-70&&/^#head_/.test(key))animateHaku19190(img,2);
        else if(isHaku&&img&&!(x===55&&y===WINSIZE.height-60))animateHaku19190(img,false);
        return img;
    };
})();
if(typeof ActivityItemRender!=='undefined'){
    (function(){
        var row=ActivityItemRender.prototype.init_bg;
        ActivityItemRender.prototype.init_bg=function(){
            var r=row.apply(this,arguments),d=this._data;
            if(d&&d.kind==80361&&d.id>=15836300&&d.id<=15836313)
                NumUnit.initLabelYellow(-230,-19,this,17,'3.600 Xu Cược');
            return r;
        };
    })();
}
if(typeof SelectHeadView!=='undefined'){
    (function(){
        var scroll=SelectHeadView.prototype.initScroll;
        SelectHeadView.prototype.initScroll=function(){
            prepareHaku19190();
            var list=Config.player_head;
            var heads={0:list[19190]};
            for(var key in list)if(key!='19190')heads[key]=list[key];
            Config.player_head=heads;
            try{return scroll.apply(this,arguments);}
            finally{Config.player_head=list;}
        };
    })();
}
/* BAR306 END */

/* ShinobiClaimThreeV1 */
;(function(){
 function install(){
  if(typeof ActiveView==='undefined')return false;
  var proto=ActiveView.prototype,select=proto.onSelect,exit=proto.onExit;
  if(proto._threeInstalled)return true;
  proto._threeInstalled=true;
  function supported(d){
   return d && ({5:1060,6:1070,12:1050})[+d.types]===+d.kind;
  }
  function eligible(v){
   var d=v._data,out=[],seen={};
   if(!supported(d))return out;
   v._activitys.forEach(function(group){
    group.forEach(function(r){
     var target=parseInt(r.conditions,10);
     if(r.types==d.types && r.kind==d.kind && +r.id>0 && !seen[r.id] &&
        +r.has_received===0 && target>0 && +r.process>=target){
      seen[r.id]=true;
      out.push(r);
     }
    });
   });
   return out;
  }
  function sync(v){
   var show=supported(v._data),b=v._threeButton;
   if(!show){if(b)b.setVisible(false);return;}
   if(!b){
    var menu=cc.Menu.create();
    menu.setPosition(0,0);
    v._bg.addChild(menu,6);
    b=v._threeButton=new cc.MenuItemImage(UiRes.button_middle_up,UiRes.button_middle_down,function(){claim(v);},v);
    NumUnit.initLabelYellow(b.width/2,b.height/2,b,23,'Nhận tất cả');
    b.setScale(133/b.width);
    b.setPosition(808,v._bg.height-69);
    menu.addChild(b);
   }
   var ready=!v._claimPending && eligible(v).length>0;
   b.setVisible(true);
   b.setEnabled(ready);
   b.setOpacity(ready?255:135);
  }
  function claim(v){
   if(v._claimPending || v._threeStop)return;
   var rows=eligible(v);
   if(!rows.length)return;
   var dispatcher=EventDispatcher.shared(),cmd=SVRCMD.ReceivedEventAward;
   var n=0,items=[],current,done=false;
   v._claimPending=true;
   sync(v);
   Loading.add();
   function timeout(){finish(true,false);}
   function finish(failed,closing){
    if(done)return;
    done=true;
    dispatcher.removeListenerByDelgate(v,cmd);
    v.unschedule(timeout);
    v._claimPending=false;
    v._threeStop=null;
    Loading.remove();
    if(closing)return;
    var tag=v._selectedBtnTag;
    v.initScroll();
    var btn=v._findBtnByTag(tag);
    if(btn)v.onSelect(btn);else sync(v);
    if(n)v.addChild(new ExchangeRewardView(items,'Đã nhận '+n+' mốc',''),20);
    if(failed)NumUnit.prompts('Đã dừng nhận quà. Mở lại sự kiện để kiểm tra.');
   }
   v._threeStop=function(){finish(false,true);};
   function next(){
    current=rows[n];
    v.scheduleOnce(timeout,15);
    Netty.shared().sendPackage(cmd,[current.types,current.id,1]);
   }
   dispatcher.addListener(cmd,function(name,pkt){
    if(done)return;
    if(!pkt || pkgReader.getPkgError(pkt) || !pkt.data || +pkt.data.id!==+current.id){
     finish(true,false);return;
    }
    v.unschedule(timeout);
    current.has_received=1;
    current.items.forEach(function(item){
     for(var j=0;j<items.length;j++){
      if(items[j].type==item.type && items[j].item_id==item.item_id){
       items[j].amount+=+item.amount;
       return;
      }
     }
     var copy={};
     for(var k in item)if(item.hasOwnProperty(k))copy[k]=item[k];
     copy.amount=+item.amount;
     items.push(copy);
    });
    n++;
    if(n===rows.length)finish(false,false);else next();
   },v);
   next();
  }
  proto.onSelect=function(){
   var result=select.apply(this,arguments);
   sync(this);
   return result;
  };
  proto.onExit=function(){
   if(this._threeStop)this._threeStop();
   return exit.apply(this,arguments);
  };
  return true;
 }
 if(!install() && typeof MainSceneLayer!=='undefined'){
  var orig=MainSceneLayer.prototype.initBg;
  MainSceneLayer.prototype.initBg=function(){install();return orig.apply(this,arguments);};
 }
})();


; (function installFastTacticSync() {
    if (typeof Player === "undefined" || typeof Netty === "undefined") return;
    var player = Player.prototype;
    if (player._fastTacticSyncV1 || typeof player.updatePlayerHeroTactics !== "function") return;
    player._fastTacticSyncV1 = true;

    // The server reads the first capability on each connection.
    var send = Netty.prototype.sendPackage;
    Netty.prototype.sendPackage = function (command, args) {
        if (command !== "GetAllEvents" || typeof player.updateTacticsBatch !== "function" ||
            typeof player.deleteTacticsBatch !== "function") {
            return send.apply(this, arguments);
        }
        var flags = (args || []).filter(function (flag) { return flag !== "secret_batch_v1"; });
        flags.unshift("secret_batch_v1");
        return send.call(this, command, flags);
    };

    // Index the inventory once per refresh. Keep book, gem and tool order.
    player.updatePlayerHeroTactics = function () {
        var books = {}, gems = {};
        for (var index in this.tactics) {
            var item = this.tactics[index];
            if (!item || !item.equipData || !item.heroId) continue;
            var type = item.equipData.type;
            if (type != Tactic.tacticType && type != Tactic.gemType) continue;
            var groups = type == Tactic.tacticType ? books : gems;
            var list = groups[item.heroId] || (groups[item.heroId] = []);
            list.push({cfg: Config.skill[item.equipData.skill], level: item.level});
        }
        for (var key in this.getHeros) {
            var hero = this.getHeros[key];
            var id = hero.config.id;
            hero._tacticSkills = (books[id] || []).concat(gems[id] || []);
            hero.updateNinjaToolTactics();
        }
    };
})();

/* KAWAKI-RB-UI begin */
;(function () {
    if (typeof cc === "undefined" || !cc.spriteFrameCache) return;
    var cache = cc.spriteFrameCache, PLIST = "res/character/kawaki_ui2.plist", PNG = "res/character/kawaki_ui2.png";
    var NAMES = ["head_19200.jpg", "head_19201.jpg", "skill_192001.jpg", "skill_192002.jpg", "skill_192003.jpg",
        "skill_192004.jpg", "skill_192005.jpg", "skill_192006.jpg", "skill_192007.jpg", "head_19210.jpg", "head_19211.jpg", "item_19210.jpg", "skill_192101.jpg", "skill_192102.jpg", "skill_192103.jpg", "skill_192104.jpg", "skill_192105.jpg", "skill_192106.jpg", "skill_192107.jpg"];
    var tex = null, busy = false, times = 0;
    function force() {
        if (busy || times > 30) return; busy = true; times++;
        try {
            for (var i = 0; i < NAMES.length; i++) if (cache.getSpriteFrame(NAMES[i])) cache.removeSpriteFrameByName(NAMES[i]);
            if (cache.removeSpriteFramesFromFile) try { cache.removeSpriteFramesFromFile(PLIST); } catch (e1) {}
            cache.addSpriteFrames(PLIST, PNG);
            var f = cache.getSpriteFrame(NAMES[0]);
            tex = f ? f.getTexture() : null;
        } catch (e) { cc.log("[Kawaki RB] nap kawaki_ui loi: " + e); }
        busy = false;
    }
    function check() {
        try {
            for (var i = 0; i < NAMES.length; i++) {
                var f = cache.getSpriteFrame(NAMES[i]);
                if (!f || !tex || f.getTexture() !== tex) { force(); return; }
            }
        } catch (e) {}
    }
    force();
    if (typeof setInterval === "function") setInterval(check, 1500);
})();
/* KAWAKI-RB-UI end */

/* bang du lieu: raid */
(function () {
    if (typeof RaidTeam === "undefined" || !RaidTeam.damageSummary) return;
    var summary = RaidTeam.damageSummary;
    RaidTeam.damageSummary = function (bm) {
        var rows = summary.apply(this, arguments);
        rows.replaydata = bm.replaydata;
        return rows;
    };
})();
