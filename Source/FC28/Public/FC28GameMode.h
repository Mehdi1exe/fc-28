#pragma once

#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "FC28GameMode.generated.h"

class AFootballBall;
class AFootballPlayer;

UCLASS()
class FC28_API AFC28GameMode : public AGameModeBase
{
    GENERATED_BODY()

public:
    AFC28GameMode();
    virtual void BeginPlay() override;

    void RegisterGoal(bool bBlueScored);

    UFUNCTION(BlueprintPure, Category="Match")
    int32 GetBlueScore() const { return BlueScore; }

    UFUNCTION(BlueprintPure, Category="Match")
    int32 GetRedScore() const { return RedScore; }

protected:
    UPROPERTY()
    TObjectPtr<AFootballBall> MatchBall;

    UPROPERTY()
    int32 BlueScore = 0;

    UPROPERTY()
    int32 RedScore = 0;
};
