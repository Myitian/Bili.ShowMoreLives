// ==UserScript==
// @name        Bilibili 动态页显示当前所有直播
// @description 显示当前所有直播
// @version     3.1
// @author      Myitian
// @license     MIT
// @namespace   myitian.bili.tPage-showMoreLives
// @match       t.bilibili.com/*
// @icon        https://www.bilibili.com/favicon.ico
// @grant       none
// ==/UserScript==

/**
 * @template T
 * @typedef {Object} BiliResponse
 * @property {number} code
 * @property {string} message
 * @property {T} data
 */
/**
 * @typedef {Object} UserFollowingItem
 * @property {number} roomid
 * @property {string} uname
 * @property {string} title
 * @property {string} face
 * @property {0|1} live_status
 */
/**
 * @typedef {Object} UserFollowing
 * @property {string} title
 * @property {number} pageSize
 * @property {number} totalPage
 * @property {UserFollowingItem[]} list
 */
/**
 * @typedef {Object} RoomInfo
 * @property {number} area_id
 * @property {string} area_name
 * @property {number} parent_area_id
 */
/**
 * @typedef {Object} FullRoomInfo
 * @property {RoomInfo} room_info
 */

/**
 * 打开面板
 */
async function moreBtn() {
    // 基底div
    const base = document.createElement('div');
    base.className = 'sml-base'
    base.id = 'sml-base';
    base.innerHTML = `
$$$$$replace$$$$$
`;
    const refresh = base.querySelector('.sml-refresh');
    refresh.addEventListener('click', loadContent);
    const exit = base.querySelector('.sml-exit');
    exit.addEventListener('click', exitBtn);
    document.body.appendChild(base);
    await loadContent();
}

/**
 * 加载内容
 */
async function loadContent() {
    const livepanel = document.querySelector('#sml-livepanel');
    livepanel.innerHTML = '';
    /** @type {HTMLSpanElement} */
    const titlesp2 = document.querySelector('#sml-titlesp2');
    let liveCount = 0;
    let hasMore = true;
    let page = 1;
    let maxPage = 1;
    while (hasMore && page <= maxPage) {
        const resp = await fetch(`https://api.live.bilibili.com/xlive/web-ucenter/user/following?page_size=29&page=${page}`, {
            credentials: "include"
        });
        if (!resp.ok) {
            const err = document.createElement('p');
            err.className = 'sml-center';
            err.innerText = `直播数据获取失败！（${resp.status}）\n${await resp.text()}`;
            livepanel.appendChild(err);
        } else {
            /** @type {BiliResponse<UserFollowing>} */
            const json = await resp.json();
            const jsondata = json.data;
            maxPage = jsondata.totalPage;
            for (const user of jsondata.list) {
                if (user.live_status == 0) {
                    hasMore = false;
                    break;
                }
                liveCount++;
                const roomid = user.roomid;
                const link = `https://live.bilibili.com/${roomid}`
                /** 容器div */
                const livecontainer = document.createElement('div');
                livecontainer.className = 'sml-livecontainer';
                /** UP主头像a */
                const a1 = document.createElement('a');
                a1.className = 'sml-block sml-a1';
                a1.style = `background-image:url('${user.face}@50w_50h.png');`;
                a1.href = link;
                a1.target = '_blank';
                /** 直播信息a */
                const a2 = document.createElement('a');
                a2.className = 'sml-block sml-a2';
                a2.href = link;
                a2.target = '_blank';
                /** UP主名称div */
                const upname = document.createElement('div');
                upname.className = 'sml-word sml-block sml-upname';
                upname.innerText = user.uname;
                /** 分区名称div */
                const areaname = document.createElement('a');
                areaname.className = 'sml-word sml-block sml-areaname';
                areaname.target = '_blank';
                /** 直播名称div */
                const livename = document.createElement('div');
                livename.className = 'sml-word sml-block sml-livename';
                livename.innerText = user.title;

                fetch(`https://api.live.bilibili.com/xlive/web-room/v1/index/getInfoByRoom?room_id=${roomid}`, {
                    credentials: "include"
                }).then(async resp => {
                    if (!resp.ok) {
                        return;
                    }
                    /** @type {BiliResponse<FullRoomInfo>} */
                    const json = await resp.json();
                    const jsondata = json.data.room_info;
                    areaname.innerText = jsondata.area_name;
                    areaname.href = `https://live.bilibili.com/p/eden/area-tags?parentAreaId=${jsondata.parent_area_id}&areaId=${jsondata.area_id}`;
                });
                a2.appendChild(upname);
                a2.appendChild(areaname);
                a2.appendChild(livename);
                livecontainer.appendChild(a1);
                livecontainer.appendChild(a2);
                livepanel.appendChild(livecontainer);
            }
        }
        page++;
        titlesp2.innerText = `（${liveCount}）`; // 人数
    }
    if (liveCount == 0) {
        const err = document.createElement('p');
        err.className = 'sml-center';
        err.innerText = '当前无直播';
        livepanel.appendChild(err);
    }
}

/**
 * 退出面板
 */
function exitBtn() {
    document.body.removeChild(document.querySelector('#sml-base'));
}

/**
 * 重新放置元素，清除事件处理器
 * @param {Element} oldEelement
 * @returns {Element}
 */
function replaceElement(oldEelement) {
    const newElement = document.createElement(oldEelement.tagName);
    for (const t of oldEelement.attributes) {
        newElement.setAttribute(t.name, t.value);
    }
    for (const t of oldEelement.childNodes) {
        newElement.appendChild(t);
    }
    const parent = oldEelement.parentElement;
    const next = oldEelement.nextSibling;
    parent.removeChild(oldEelement);
    parent.insertBefore(newElement, next);
    return newElement;
}

/**
 * 替换按钮功能
 */
function replaceBtnFunc() {
    const moreBtnEle = document.querySelector('.bili-dyn-live-users__more');
    if (moreBtnEle) {
        if (!document.querySelector('#sml-stop-event')) {
            const moreBtnEleNew = replaceElement(moreBtnEle);
            moreBtnEleNew.id = 'sml-stop-event';
            moreBtnEleNew.addEventListener('click', moreBtn);
        }
        window.removeEventListener('keydown', replaceBtnFunc);
        window.removeEventListener('mousemove', replaceBtnFunc);
        window.removeEventListener('mousedown', replaceBtnFunc);
    }
}

window.addEventListener('keydown', replaceBtnFunc);
window.addEventListener('mousemove', replaceBtnFunc);
window.addEventListener('mousedown', replaceBtnFunc);