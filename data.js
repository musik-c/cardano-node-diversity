window.SNAPSHOT = {
  "date": "2027-01-01T14:28:49+00:00",
  "scenarios": [
    {
      "id": "cbor-decoding",
      "title": "CBOR decoding",
      "kind": "functional",
      "path": "scenarios/cbor-decoding/"
    },
    {
      "id": "ledger-rules",
      "title": "Ledger Rules",
      "kind": "functional",
      "path": "scenarios/ledger-rules/"
    },
    {
      "id": "uplc-conformance",
      "title": "UPLC functional tests",
      "kind": "functional",
      "path": "scenarios/uplc-conformance/"
    }
  ],
  "nodes": [
    {
      "name": "Amaru",
      "language": "Rust",
      "repository": "https://github.com/pragma-org/amaru",
      "website": "https://amaru.global",
      "scores": {
        "cbor-decoding": {
          "passed": 50644,
          "total": 50644,
          "outdated": false
        },
        "ledger-rules": {
          "passed": 408,
          "total": 408,
          "outdated": false
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Dingo",
      "language": "Go",
      "repository": "https://github.com/blinklabs-io/dingo",
      "website": "https://docs.blinklabs.io/guides/dingo/001-dingo/",
      "scores": {
        "cbor-decoding": {
          "passed": 50644,
          "total": 50644,
          "outdated": false
        },
        "ledger-rules": {
          "passed": 408,
          "total": 408,
          "outdated": false
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Yano",
      "language": "Java",
      "repository": "https://github.com/bloxbean/yano",
      "website": "https://getyano.dev",
      "scores": {
        "cbor-decoding": {
          "passed": 50579,
          "total": 50644,
          "outdated": false
        },
        "ledger-rules": {
          "passed": 408,
          "total": 408,
          "outdated": true
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Scarab",
      "language": "Scala",
      "repository": "https://github.com/KD5UJC-XYZ/scarab",
      "website": "",
      "scores": {
        "cbor-decoding": {
          "passed": 50580,
          "total": 50644,
          "outdated": false
        },
        "ledger-rules": {
          "passed": 408,
          "total": 408,
          "outdated": true
        },
        "uplc-conformance": {
          "passed": 1063,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Cardano node",
      "language": "Haskell",
      "repository": "https://github.com/IntersectMBO/cardano-ledger",
      "website": "https://cardano.org/",
      "scores": {
        "cbor-decoding": {
          "passed": 50644,
          "total": 50644,
          "outdated": true
        },
        "ledger-rules": {
          "passed": 408,
          "total": 408,
          "outdated": true
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Bean",
      "language": "Java",
      "repository": "https://github.com/zw3rk/bean",
      "website": "https://bean.zw3rk.com",
      "scores": {
        "cbor-decoding": {
          "passed": 50644,
          "total": 50644,
          "outdated": false
        },
        "ledger-rules": {
          "passed": 368,
          "total": 408,
          "outdated": true
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    },
    {
      "name": "Turbo",
      "language": "C++",
      "repository": "https://github.com/r2rationality/turbocardano",
      "website": "https://github.com/r2rationality/turbocardano",
      "scores": {
        "cbor-decoding": {
          "passed": 49820,
          "total": 50644,
          "outdated": false
        },
        "uplc-conformance": {
          "passed": 1064,
          "total": 1064,
          "outdated": false
        }
      }
    }
  ]
};
